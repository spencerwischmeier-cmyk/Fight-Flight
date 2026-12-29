# Missions: how the campaign is put together

These files in `src/`, and the `zone: missions` part of `index.html`:

| File | What is in it |
| --- | --- |
| `mission-data.js` | The missions, as plain data. The comment at the top says what every field means. |
| `mission-lines.js` | Every radio line the missions speak that is theirs alone: key, speaker, exact words. |
| `mission-logic.js` | The rules: phases, objectives, fail rules, difficulty, score, rank, the saved record, and the sums for placing a group by a goal. No page, no 3D; runs in Node. |
| `missions.js` | The page's side: mission list, briefing, debrief, the closing screen, the objective readout, music, and the wiring into the fight (sending groups, convoys and ground targets in, hearing what was shot down, sunk, destroyed or got through, telling the display where to point). |
| `mission-convoy.js` | The transports of an escort: their line across the sea, how they fly, and the enemy flights that go for them. |
| `mission-low.js` | A low run: how sure the radars are of the jet (`Watch`), and putting ground targets to sleep and waking them. |
| `mission-fortress.js` | The hunt for the Nightwharf (`Hunt`): its echo in the cloud, when it sinks and opens, what is under it as it falls, its checkpoints. |
| `mission-daily.js` | The daily sortie: a mission made from the date, and its record (best, streak, pay). |
| `mission-rivals.js`, `rival-paints.js` | The six rivals: who they are, what they say, their badges, their duels as missions; and the paint each one gives up. |
| `mission-needle.js` | Needle's Eye, the extra mission in the gorge; and `EXTRAS`: the missions that are not the campaign's, in the order of their story. |
| `mission-longarms.js` | Long Arms, the second extra: the submarine's winged missiles, then the boat (`Boat`). |
| `mission-ironwake.js` | Heavy Weather, the third: the cruiser Ironwake in a storm that comes and goes (`Stalk`). |
| `mission-act2.js`, `mission-swell.js`, `mission-light.js`, `mission-follow.js`, `mission-raid.js`, `mission-last.js`, `mission-drover.js`, `mission-lamps.js`, `mission-raft.js`, `mission-hunters.js`, `mission-show.js` | The second act: its missions, what runs each, and what they share ("Act two" below). |
| `mission-silence.js`, `mission-icebreaker.js`, `mission-candle.js`, `mission-ice.js`, `mission-cornice.js`; `mission-north.js`, `mission-north-look.js`, `mission-north-plans.js` | The five of round 33 in the second act; what they share, what they draw, and what the briefing's table shows for all ten. |
| `mission-act3.js`, `mission-lines-3.js`, `mission-sand.js`, `mission-landfall.js`, `-wells`, `-devil`, `-stair`, `-glass`, `-caravan`, `-organ`, `-tamar`, `-patience`, `-books`, `tamarisk.js`, `rides.js`, `sand-life.js`, `sand-again.js`, `landship.js` | The third act, over the desert ("Act three" below). |
| `mission-limp.js`, `mission-wasps.js` | A moment of their own for two missions of the first act (Midnight Hold, Wasp Season): "Moments" below. |
| `mission-moments.js` | The same for Last Light, Harrow Watch, Low Tide, Long Shadows, Cold Morning, Salt Road, Slow Freight and a day of the daily sortie (round 22), and `Moment`, what they have in common. |
| `mission-struck.js` | The same for Nightwharf: the ship struck by lightning, and who comes to fetch him home (round 23). |
| `mission-tricks.js` | What Magpie and Tollgate have up their sleeves (round 22). |
| `mission-proving.js`, `mission-gates.js` | The proving flights (below). |

## The ten missions

1. **Last Light** (Sable Reach, dusk): a first dogfight. Two scout drones, four fighters in pairs, then an ace with
   two escorts. 9:00 limit.
2. **Harrow Watch** (Harrow, overcast): eight heavy bombers in three waves make for the island base, each wave with
   an escort. The jet starts 30 km out, pointing at the island, with the first wave 5 km ahead. A bomber that
   reaches the base (the fight says so: within 450 m) has got through; four through loses the mission. No clock:
   the bombers are the clock (left alone, the fourth is through at about 4:15).
3. **Wasp Season** (Lantern Atoll, noon): twenty-four kills in seven minutes, nearly all drones, five or six in
   the sky at a time; an ace joins for the last twelve and has to go down too.
4. **Salt Road** (Kiln Head, noon): two convoys, one after the other, each a warship leading two cargo ships in
   line for Kiln Head at 16 m/s from 8.4 km out (about six minutes), with fighters over them and an ace over the
   second. The objective counts cargo ships sunk; a cargo ship within 3.2 km of the island has got through, and
   the second one through loses the mission. The warships are worth 1,500 each but need not be sunk. The jet
   starts 15 km out. The briefing says whether the player owns Cinder rockets and what to do without them.
5. **Midnight Hold** (Harrow, night): hold the sky over the base for three minutes (`mHold` opens it, `mRelief`
   ends it). One `survive` phase: two fighters, drones at 0:22, top-ups in pairs from all round the base while
   fewer than four are left, an ace at 2:00. The three minutes do not run while the jet is down. At 2:45 the
   relief flight is seen to arrive: two friendly aircraft fly in from ahead (see "Friends").

6. **Cold Morning** (Stonewake, dawn): a strike on eight ground targets. The jet starts 13 km out. First the radar
   on the summit ("Knock out the radar 0/1": while it stands the missile sites fire half as often again), then
   everything else ("Destroy the targets 1/8", counted over the whole mission, so a target knocked out early still
   shows): three gun sites, two missile sites and two fuel tanks. The fuel tanks stand 90 m apart with a gun site
   beside them: one blast takes all three. Two fighters fly cover and two more come later. No clock and nothing
   to guard: only being shot down loses it, and it allows five times (ground fire never stops). The east missile
   site is behind the summit from the way in.
7. **Long Shadows** (Sable Reach, dusk, where Mission 1 was flown): the enemy's best, "Thorn flight". Three aces one
   after another (on 45 seconds each, or as soon as the sky is clear: a slow pilot meets two at once), a re-arm,
   then their leader (an ace with 1.6 times the armour, `tough`) with an ace wingman coming round behind on each
   side and two fighters half a minute later: eight jets in all. Four seconds into the leader's flight two wingmen
   of the player's own join, in view ahead and to the right ("Ember Two and Three are with you"); they may shoot
   down two of the five between them and then go home (see "Friends").
8. **Slow Freight** (Harrow, dawn, round 9): an escort. See "The escort" below.
9. **Low Tide** (Kiln Head, overcast, round 9): a low run. See "The low run" below.

10. **Nightwharf** (the open sea north of Harrow, storm, round 10): the hunt for the flying fortress. See below.

## The hunt (Mission 10, round 10)

Seven parts, each after the first with a checkpoint: `find`, `parts` (four guns or launchers), `parts` (three engines), `drop`, `core`,
`clear`, `reach` (home). The ship, its guns, its fall and most of what is said of it are the fight's (`src/fortress.js`, docs/MODELS-ENEMY.md);
`Hunt` in `src/mission-fortress.js` is the mission's side. `game.missions.hunt` is `{ state: 'hidden' | 'up' | 'falling' | 'down', facts, gone, at }`.

- *Found, not given.* Until the jet is within `fort.seen` (4,600 m) there is no ship in the fight at all, only an echo every five seconds that is wrong
  by up to 30% of the distance. The news `'lightning'` within 15 km puts it right for six seconds. Then the real one is sent in with its tower
  just clear of the cloud (1,760 m) and climbs to `fort.y`.
- *What a part asks of it* (a phase's `fort`): `{ drones: n }` pairs from its hangar, `{ sink: true }` down to `fort.deep` at up to `fort.dive` m/s,
  `{ open: true }` the core. It is sent in with `opens: Infinity`, so shooting more of it away than asked never opens the core early. `fort.soft` is the share
  of the usual armour each kind of part has here.
- *The core can be locked through cloud* (`e.bright`, one word in `combat._targeting`). Without it the last part took the stand-ins two to twenty minutes: a jet
  turning at 420 m/s is carried up into the cloud 250 m above the ship.
- *Under it.* From 3.5 s into the fall, within 170 m of its middle and below it, or near where it lands, costs 60 once in four seconds. Never a whole jet.
- *Home.* The phase's `sky: 'dawn'` changes the sky behind a pale veil (`#m-veil`, one element the browser fades: 1.3 s up, the sky changed at 1.5 s, 2.6 s down);
  it was worked out while the ship sank (`prepareSky`). `least: 32` keeps the part from being over before the light is seen.
- *Flown*: the table under Score. About 5 minutes for the sharp stand-in, 7 for the fair one, 11 for the slow one on Normal.

## The rivals (round 11)

Six named pilots, one against one: Magpie (Pennant, Lantern Atoll, noon), Tollgate (Ironbark, Kiln Head, dusk), Wren (Wishbone, Cleftmoor's gorge,
overcast), Lamplighter (Switchback, over the town, night), Daybreak (Longreach, out of the sun over the cloud, dawn), Old Seven (your own Ashwing, the storm).
`RIVALS` has everything about each; `DUELS` makes the ordinary missions out of it (`m.rival`, objective `{ type: 'duel' }`, mood 'duel'), so
`MissionRun`, the record, the briefing and the debrief are the campaign's own. Their ids (`rival-magpie` ...) are kept in the same record (`missions`), each opened
by the one before; they are never counted in the campaign (`campaign()` reads `MISSIONS`).

- *The list has two sides.* One button (`#list-flip`) turns it over: the missions and the daily sortie; the rivals and the proving flights.
- *Who is fought.* `sendRival` in `missions.js` asks the fight for `combat.spawnAce({ name, aircraft, paint, trick, last, skill 1 to 5, armour })` (`src/duels.js`); a fight
  without it gives an ace with his armour, turn, trick and quicker flares. The readout counts his armour; `rivalTick` says his lines at a half and at a fifth.
  *Teeth:* flown by the stand-ins no named ace ever fired (an ace waits until he is off the player's nose, and fires only within 19 degrees of his own), so a rival's `k` gets
  `placed: 0` and a `fireCone` of 30 to 55 degrees by his skill. A pilot who stays on him is still not shot at; one with a third of the stick meets one to seven missiles in three to five minutes.
- *Five lines each* (`RIVAL_LINES`, keys `rvMagpieIn`, `Hit`, `Half`, `Last`, `Down`); each is a speaker of their own (`who: 'magpie'`), named on the subtitle by `SPEAKERS`.
- *The prize.* `prize` credits the first time, and the paint. **A paint that is won has the id of what wins it** (`won` on the scheme, no price): `prizePaint(id)` hands it to
  `progress.give('paint', id)` after any win, so a scheme called `nightwharf` goes to whoever wins that mission. Everything new in the hangar after a win
  (paint or aircraft, whoever gave it) is named in the debrief.
- *Two with a trick of their own* (round 22, `src/mission-tricks.js`). *Magpie*, at 62% of his armour, sends out a double of tin in his own aircraft and colours: it never fires, one hit is enough for it, and it does not win the duel; the one that smokes is him. *Tollgate* has a warship at anchor under the fight, his gatehouse (guns at 0.45, no missiles):
  whenever he goes his usual way (`toll`) the way is over it. It is marked; it can be gone round, or sunk for 500 points, and then he turns round and fights.
- `game.missions.rivals`: `{ list, beaten, all, foe, who }`; `'mission:end'` carries `rival` (the id, or null). One life to spare (`lives: 1`).

## Needle's Eye (round 11)

The first extra after the campaign (`EXTRAS`, `extra: true`; row `data-extra`, open once the last mission is won, never counted in the campaign). A low run with walls:
in from the sea, up the gorge under the first arch to the fork, left to the yard at the dead end under the falls, and out by the south arm with everything awake.

- The marks are read off the gorge's own lines (`src/gorge.js`), so they stay over water (the check: 60 m of it all round). `gorge: true`: a mark gone past is not
  waited for, and a jet shot down is put back at the last mark, 150 m up, pointing at the next.
- The yard is the fight's (`combat.spawnHideout`, `src/hideout.js`: `hideout: { after: 0, guns: 4, launchers: 2 }`, its ship on `soft: 0.6` of its armour). The gates open as he
  comes low and shut after ten seconds: one good run or two. What is on the rim is the post `falls` and sleeps until its radar finds him. Without a hideout the mission
  puts down its own twelve targets and the fuel is what has to go (`{ type: 'targets', kind: 'fuel', or: 'dock' }`).
- `hot: true` on a target: awake from the start of a low run. `with: true`: put down beside the hideout too.

## The extras are one story (rounds 12 and 13)

`EXTRAS`: the yard that built the Nightwharf (Needle's Eye), the boat that got away from it (Long Arms), the cruiser that is left (Heavy Weather), the station that told them all where to look (Hard Frost). All four open with the
campaign's last win; the blurb of each says why it comes now, the list numbers them +1 to +5 (White Water came in round 21; it had fifteen rows before the second act, keeps to the screen and scrolls inside, and fades at its lower edge while there is more: `moreRows`), and the debrief of one leads on to the next. `game.missions.extras` is their list.

## Long Arms (round 12)

Three parts: `{ type: 'salvo' }` (her first missiles have all been shot down or are through), `{ type: 'boat' }` (her back is broken and nothing of hers is in the air), and home. Four missiles through
lose it (`leaks`; five on Easy, three on Hard). `goal.town` puts the goal on the island's town, not its base.

- The boat is the fight's (`combat.spawnSubmarine`, `src/submarine.js`; her missiles are enemies of kind `winged`, 400 points). `Boat` (`game.missions.boat`) counts: `facts` is `{ first, sent, stopped, flying, fired,
  done, down, gone, parts }`. It hears `sub:up`, `sub:fire` (its second detail is how many of the salvo are still to come), `sub:dive`, `sub:part`, `sub:phase` ('falling' is the win) and `winged:hit`.
  Her lines on the radio are the fight's own (`sb...`); ours are only the briefing, the first salvo done, one through, and the win.
- In a fight without her a warship lies still in her place and sends bombers. `keep()` holds only where she was: taken up again she comes afresh.
- Stand-ins, with the real boat: about 5 minutes for the sharp one, 6 the fair, 7 the slow; none lost it on any level. Left alone, four are through at about 3:00.

## Heavy Weather (round 12)

Four parts: `close` (within 2,700 m of her over the sea), `strip` (break her open: four points' worth, the engine room counts two), `core` (the magazine), home.

- *The weather turns.* A phase's `turn: [sky, seconds]` asks `scenery.changeSky` (nothing jumps; behind the veil where it is missing). Overcast to storm over 40 s as he sets out, storm to rainbow over 30 s as she sinks.
  Taken up from a checkpoint the mission starts in the weather it had come to (`skyAt`).
- *Unseen or not* (`Stalk`). Her radar sees 9,500 m, but not through cloud, nor a jet under 70 m until it is 3,200 m off. The bar on the readout is a low run's. Unseen he gets 1,500 and the first pass free: she is asleep until
  he hits her or is 900 m away (`cruiser.wakes`, one word in `src/fortress.js`). Seen: 800 off, and every gun awake. In the first half minute the old cloud is thinning and the new one is not there yet: who boosts straight in is seen.
- *Radar or turrets first.* Her radar is soft (0.6) and calls fighters in at 75, 120 and 165 s of the second part: two or three passes at it, and the later ones never come. A group with `unless: 'radar'` never comes once that part is gone; what those jets would have been worth is paid at 60% (`SCORE.spared`, row "Jets never called in"), so the safer way is not the poorer one.
  Friends with `parts: { turret: 2 }` come in when so many parts are gone.
- Her two escorts are worth 1,500 each and need not be sunk; they hold their long missiles until one is hit or he is close, and stop for her crew when she goes down (`calm`).
- Round 13: her parts take a third less (`soft` 0.45, the core 0.36). Stand-ins: 5:30 to 7:30 for the sharp and the fair one, 7:30 to 12 for the slow, which never won on Hard.

## Hard Frost (round 13)

`src/mission-hardfrost.js`, the fourth extra: from the Morrow (`from: 'carrier'`) in the dark, low up the Long Sound at Hoarfell, the station at Farwatch, a pair of aces over the glacier, home to the ship (`home: 'carrier'`) as it
turns to dawn over 45 s. A low run with walls (`low`, `gorge`), as Needle's Eye. Everything it needs has a stand-in, so it flies without any of the other parts.

- *The ship* (`ship: { x, z, toward, speed }`, metres from the goal): `place()` calls `game.carrier.place(...)` and sets `game.takeoff.from`; `onEnd` takes her away again. A phase's `to` with `ship: true` follows her (`placeOf`). The landing is offered with `at: 'carrier'` only when she is there.
- *The station*: a group `{ station: {...}, soft, guns, sites }`. `combat.spawnStation` where the fight has it (`station()`: all its parts are one post, `farwatch`, asleep until a dome finds the jet or something is hit); else `sites`, two radars for the domes. `soft`: the domes' armour, `guns`: the guns' strength.
  The station's own radio is silent until the second part (`station.quiet`).
- *Helicopters*: `{ helis: { n, lifters, high, hold, path: [points of the Sound] } }`. *The pair*: `{ pair: true, from: { x, z } }` sends `PAIR` (`combat.spawnPair`; two plain aces without it); the objective `{ type: 'pair' }` counts those two and nobody else (`game.missions.pair`: `{ list, left, down }`).
  Flint and Tinder are two voices of their own (`SPEAKERS`); what they call out goes by `pair:hunt`, `pair:swap`, `pair:alone` (`pairLine`).
- A part with no `via` has its own `at` to begin again from after being shot down.
- The headland hides the station from the way in: it is taken from above, or from the head of the Sound. Stand-ins (in a mix with the station, the pilots and the weapons of round 13): 2:20 to 3:40 for the sharp one, 3:30 to 4:20 the fair, 4:40 to 5:40 the slow.
- `node tools/missionfrosttest.node.mjs [level] [flights] [show]`. In the browser `missionfrosttest.chrome.mjs [prefix] [lost]` flies the same mission on the real page, film, trap, debrief and all: it takes `requestAnimationFrame` away from the browser, steps the game forty to the second and draws only the frames it takes pictures of, so a busy machine makes it slow but not wrong (`window.__t` there: copy it for other missions). `lost`: only the lost screen with its five buttons, at three sizes.

## White Water (round 21)

`src/mission-white.js`, the fifth extra: four skimmers (FOES' `combat.spawnSkimmer`, `src/skimmer.js`) run for the Morrow out of the evening sun: one; two from two sides; and one that comes for him (`stays`) and at half its armour runs for the ship after all. Run by a class (`White`, in `JOBS`), its parts are `job`s.

- It is a race: at 158 m/s the first is there after 98 s. One that is gone without having been shot down has got through (`leaks: 3`; two on Hard), and the Morrow is hit where it is seen. 60 points for every kilometre from her at which one is stopped.
- `WAVES`: metres from the ship, degrees from the sun, its armour (255 to 390, whatever a skimmer has elsewhere: at 460 they took the middling stand-in eight hits each and beat him). The guns, not the missiles, are what wear a pilot down: whoever sits within 1,500 m behind one pays for it.
- Without skimmers in the fight a heavy comes in low in each one's place, so it flies on any branch.
- Stand-ins (five each on three levels, with FOES' skimmer of the end of round 21): all won, the slow one shot down four times on the way. Audit: nothing broke a rule.

## Coming home (round 12)

A won mission whose last part has `mood: 'home'` (Nightwharf, Long Arms, Heavy Weather, Hard Frost) asks `game.landing.offer({ why: 'mission', onDone })` once the words "Mission accomplished" have stood their time. The sortie waits
(`homing`) until `onDone` is called; the debrief then says how the landing went and what it paid. No landing in the game, or none to be had just then: straight to the debrief, as before.

## The first hour (round 13)

A new pilot was shot down four times in Harrow Watch (Mission 2) on Normal and twice on Easy, nearly all of it by the bombers' tail guns: they flew in a box and covered each other. In that mission they are now `loose` (no box) and their
guns hit at `guns: 0.55` to `0.65` of their strength (round 23 again: they had crept up to 0.8, and took more than a whole jet a flight) (0.6 of that again on Easy; `e.aft`, read in `src/combat.js`), and the briefing and a notice say to come at them from the side. Boxes begin with the later missions.

- `FIRST=1 node tools/missionranks.node.mjs normal,easy 4 last-light,...` flies a pilot worse than the slow one: somebody's first hour (half the stick, a missile every eight seconds, one warning in four answered). Missions 1 to 3 on Easy: 0, 1 and 1 jets lost; on Normal 1, 3.6 and 3.4.
- *Salt Road* was his wall on Normal (lost four times in four): the first convoy's warship has no missiles and guns at 0.55, the second's fires fewer (`guns`, `missiles: false` on a group of ships). *Wasp Season* keeps five in the sky, not six, and they wait longer.
- *A level easier*: the debrief of a lost mission offers "Fly it on Easy" (from Hard: "on Normal"): in the campaign's first four at once, elsewhere from the second loss running. Not in the daily sortie.
- *Hints in the words of what he holds*: a tip may have `pad`, the notice for somebody with a controller (`game.controls.pad`).
- Being seen by radar costs at most twice 800, however often.

## Moments (round 21)

A mission of the first act may have a class of its own as the second act's have (`JOBS` in `src/mission-act2.js`), beside its ordinary rules: it is made as the flight begins and called every frame.

- **Midnight Hold: Drover One, on fire** (`src/mission-limp.js`, `LIMP`). 54 s in, a light comes in from the sea 12 km out: one engine burning, no wheels. He flies by hand down a slope to the runway (`game.scenery.base`), 95 s of it, and slides 350 m on his belly
  in sparks. What runs out of him burns (round 23): five small fires down the runway (`ROAD`) and a larger one where he stops, all of them `scars.js`'s (they light their own smoke). Two fighters come up behind him after nine seconds (`hunters`; one on Easy). A hit costs him about thirty of `armour`; left alone he is lost one to two times in three, covered by a middling pilot he gets down two times in three on Normal. Down: 900 points. Lost: nothing but the words, and
  the crew gets out (he flies again in the eighth mission). It never wins or loses the hold.
- **Wasp Season: the wedge** (`src/mission-wasps.js`). For the last twelve their ace brings five drones in a wedge behind him; they break when he is 2 km off, when one is hit, or after 16 s. (Round 23: each flies its place itself, within a metre or two, not toward it; the whole of it comes in 450 to 1,700 m over him, at whichever height has the least cloud before and behind it, `_clear`, each on a white thread.) (Into a clear sky a waiting group is sent early; since round 22 whatever is due within half a second of it comes with it: until then the ace came alone and the wedge 18 s after him.) When the ace goes down every drone flies blind for 15 s (`LOST`). The sky is let
  thin out before he comes (`first: 26` on the part's reinforcements). A pilot in his first hour does neither better nor worse than before.

Round 22, all seven in `src/mission-moments.js` (with round 21's two and round 23's Nightwharf every one of the first ten has one), looked at one by one by `tools/missionmomenttest.node.mjs`. A class with `plain: true` leaves the marks to the mission; `mine(e)` says that an enemy is the class's own: its end is told to the class and the rules do not count it.

- (On a phone held upright, `thin`, all who come alongside sit further ahead and nearer in: round 23.)
- **Last Light: two on his wings** (`First`, `FIRST`). The first thing anybody sees of the campaign: Ember Two and Three, 55 m off, one a side, for seven seconds; "out of fuel, it is all yours"; first one and then the other rolls away and climbs for home. Nothing is counted.
- **Harrow Watch: the field** (`Field`, `FIELD`; also a daily sortie with bombers). A bomber that got through used to vanish and nothing fell. Now nine bombs go across the grass beside the runway along its way in, and up to six fires burn there until the end. From 5.6 km out the field's own guns are at the nearest one (tracer, and black bursts round it):
  they take some 15% off a bomber on its way in, never the last of it. All of it only while he is within 12 km.
- **Long Shadows: the salute** (`Thorn`, `SALUTE`). Their leader comes before his wingmen (they are 23 s later, the fighters 52, Ember Two and Three 26), alone, from ahead, guns cold: he lets himself be caught up, sits 54 m off the LEFT wing (round 23: on a phone the right half of the picture is thumbs and buttons) for six and a half seconds, rocks his wings, and rolls away.
  Let him: 700 points. Shot at, he goes at once and there is nothing; his own gun does not go off at him by itself meanwhile (`e.truce`, one word in `combat._gun`). He holds his place in a turn (the slot's own speed is what he flies), and is never nearer than 27 m. No GUN ring on him meanwhile (`truce`, one word in `hud.js` too).
  In a cloud nobody would see him (the lead's picture of round 23), so while there is white round Ember One or on the next three seconds of his way, he keeps 420 m ahead at the nearest height whose way is clear (`_out`), for 17 s of the part at most (`SALUTE.lead`); whoever follows him comes out of it. In real dusk clouds, 24 flights each way: his nod in clear air 23 of 24, before 17 to 19.
- **Cold Morning: the big missile** (`Rail`, `RAIL`). 13 s into the second part a winged missile is raised on the south slope in its own white breath; 50 s later (62 on Easy, 44 on Hard) it goes, low, for Harrow. Burnt on its rail 700 points, and the missile site beside it goes too (`blast`); caught in the air 300; all targets gone first 300; away: nothing but the words.
- **Salt Road: the ammunition ship** (`Powder`, `POWDER`). The middle one of the second convoy. Sunk, it burns 4.2 s and then goes up: whatever sails within 640 m loses 78% of its armour (the warship is 430 m ahead, the other cargo ship as far behind), whoever is within 950 m of it is hurt, never killed. 250 points for each it takes with it.
  It is also what a slow pilot needed: on Hard he lost this mission four times in four, now he wins it.
- **Low Tide: the lamp** (`Lamp`, `LAMP`; `lamp: true` on the mission asks for the boat's script with the briefing). In the gap between the two platforms sits Drover's second pilot in a rubber boat, two flashes and a breath, seen from five kilometres (a flare's point and halo that grow with how far off he is; round 23). Over him within 260 m and under 135 m: 400 points.
- **Slow Freight: the one who falls behind** (`Straggler`, `STRAGGLE`). 13 s into the second part Drover Two loses an engine, falls 1,600 m behind and 420 m down (`lagging`, `sinking` on the friend, read in `mission-convoy.js`), and two fighters come for him alone (`hunt(e, f)`). After 34 s his load goes over the side under three parachutes and he climbs back: 700 points. Lost, he is a transport lost, as any.

- **Nightwharf: struck** (`src/mission-struck.js`, `Struck`, `STRUCK`; round 23). While he is at its guns or its engines, at the soonest 26 s in, within 3,600 m and with the ship before him, blue fire creeps along its masts for 3.4 s; then the storm's own bolt comes out of the nearest cloud onto its tower
  (`strikeOn` in `storm.js`). Lamps, guns, flak and launchers are dead for 14 s (17 on Easy, 11 on Hard: `F.dark`, read in `fortress.js`; `F.aloft` is the blue fire, drawn with its lamps), and stutter back. Once a flight. What is shot away meanwhile: 200 points each.
  *The way home*: 7 s into the last part Drover One and Two come up to his left wing, rock their wings and throw flares; from 10 s every signal pistol on Harrow goes off, seen from fifteen kilometres. The part lasts at least 32 s for it (was 22).
  Pictures without a browser: `node tools/sceneryview.mjs shots/struck.png "$(node tools/struckin.mjs)" 640 300 2`; `node tools/firelab.mjs shots/x.jpg strike belly lamp`.

## Act two (rounds 20 and 33): The Long Cold

Ten missions after the Nightwharf, 11 to 20, **all at Hoarfell** since round 33 (`docs/AREAS.md`): the five of round 20 moved there with their sums and their ids, and five new ones between them. They are `ACT_TWO` in `src/mission-act2.js`, not `MISSIONS`: the first act is a campaign by itself.
Each has `area: 'north'`, its own `medal` and its own `plan` for the briefing's table (`src/mission-north-plans.js`; the form of `PLANS` in `src/briefing-plan.js`, with its `aims` in it). Line keys count by pack, not by number: the five of round 20 are packs 21 to 25, the five of round 33 are 26 to 30.

**The story.** Nobody told their fleet that the Nightwharf is down. It has gone north into the ice at Hoarfell round *the Commodore*. Over it all speaks *Evensong*, their controller, who does for them what Sundial does for us: tired, dry, kind, and with nowhere left to send anybody. Her word through the whole act is "turn for home, I will find you one".
Ember Two is shot down in 11 and fetched in 12; in 12 to 16 she helps from her own desk, in secret; in 17 she is fetched, with a suitcase and a cat; in 18 and 19 she tells from Sundial's desk what she knows; in 20 both talk the same sky quiet. One by one the Commodore loses his ears (13), his supplies (15), his harbour (17), his last boat (18), his last guns (19).
Words: short, dry, human. Nobody gloats. Enemies who leave are let go, and the score says so.

| | Name, place, sky | Kind | The one thing no other mission has |
| --- | --- | --- | --- |
| 11 | **Long Swell**, nine km off the Long Sound, a golden dawn | Sea battle | Two places to be at once: the Morrow, and the tenders sixteen km north along the white coast |
| 12 | **Small Light**, among the icebergs, mist, then dusk | Rescue | Finding by ear; then guarding somebody who cannot move |
| 13 | **White Silence**, the glacier and the plateau, white in falling snow | Hunt | Things nobody marks: smoke that stands, snow that blows off as he goes over low |
| 14 | **Following Sea**, from Kiln Head round Hoarfell and up the Long Sound, out of a storm into the evening | Chase | Somebody who must be followed and not shot, nor know it |
| 15 | **Icebreaker**, the pack ice north of the country, the red sun of midwinter on the edge of it | Sea battle | One ship of six counts; the ice does the rest |
| 16 | **Candle Bay**, the town in the Sound, night with northern lights | Defence | Seven small lights on the water; with the town's lamps out they stop |
| 17 | **Lights Out**, the harbour under the east wall, a black night with snow | Night raid | Searchlights: what no beam is on cannot be fired at |
| 18 | **Under the Ice**, up the Sound to the ice front, the blue hour before sunrise | Strike | The ice is the weapon |
| 19 | **The Cornice**, the west wall and the road under it, a clear winter noon, the sun full on the wall | Strike | Targets nothing can hit, and what hangs over them; one piece must be left |
| 20 | **Evensong**, the open sea off Candle Bay, red northern lights and a low moon, into morning | Last battle | Everything, and friends; most of it is won by people going home |

### Ten hours (round 34): `light`, `hour`

No two of the ten look alike. A mission may lay its own numbers over a sky of home's: `light: { dawn: { el: 1.6, az: 47, tint: ... } }` (the words of `src/sky.js`; also `air`, how thick the haze is, times the sky's own; under `night` also `snows`, how far falling snow closes the air in (0 to 1; none said, no snow), `lights`, how strong the northern lights are, and `red`), and `hour`, what the pages call it ("Before sunrise") in place of the sky's name. `game.scenery.light(m)` puts it on (missions.js, as the briefing opens and again at the start), in steps like any sky;
two seconds after he has left the mission home has its own skies again. The sky keeps its name, so whatever asks for 'dawn' (the grade, the lamps, the clock of `sky-hours.js`) goes on as it did. Not over another country: that has skies of its own.

### What falls (round 34): `src/north-white.js`

`view.falls` of a mission with a `look` (`snow`: nothing else but this): clouds of snow and spray, blocks of ice, a wave, a thread of smoke. Five draws, none while nothing falls; on the real page all of it together costs a tenth of the frame it is in (`LIST=./northcost.mjs`), and that frame half of what standing on the runway does.
`calve(x, z, dx, dz, wide, high)`: a piece of an ice front goes: a crack, blocks, a wall of water higher than the front, a wave, mist for half a minute. `slide(x0, z0, x1, z1, wide, secs)`: snow down a wall. `breath(x, y, z, r)`: snow blown off a net. `thread(i, x, y, z, high, k)`: a stove's smoke, told each frame how strong. `puff`, `block`, `wave`: one at a time.
It goes by the fight's clock and asks for each cloud whether the mountain has the sun (white in the sun, blue in the shade). In Node there is no view, and the old few puffs stand in.
`NorthJob.show(s, at, by, dx, up, dz, fov)`: the picture goes there for some seconds (the stage's `glimpse`, `src/boss.js`; any button ends it; nothing hits him; his aircraft is lifted over what is ahead of it). The first and the last slab of ice, the first and the last avalanche: whoever has just hit one is on his way up and away and would never see it.
`NorthJob.letGo(secs)`: so long into the fight at the end of a part whoever is left turns for home (600 points each, as in the other missions). Nobody hunts the last drone for three minutes.
`node tools/northfallstest.node.mjs`: does all of it come down and end, is every hour one of its own, is every picture there. Pictures: `LIST=./northlights.mjs` (the ten hours), `northfirst.mjs` (the first half minute of each, as he sees it), `northseen.mjs` (200 m, 1 km, 4 km), `northend.mjs` (the Long Night to the dawn);
`northpics.mjs` makes the pictures of the list and the briefing (`art/pic-<id>.webp`, `pic2-<id>.webp`; one taken anew gets `-2` after its name, `src/menu-pics.js`).

### What runs them (`JOBS`)

A phase with `{ type: 'job' }` is run by the mission's own class: `JOBS[id]` in `src/mission-act2.js` (its comment lists what missions.js calls). It says how its part is going in `facts` (`at`: the part it speaks of, or the rules would take the last one's "complete" for the next). A group with `job: true` is the class's to send in.
`game.missions.job` is the one flying. Also new for any mission: `whys` (words for its own ways of losing), `hints` (the debrief's advice for each), `bar` (the word beside the bar on the readout; `job.sure` fills it in the first part), a list for `calls.leak` (said in turn, null: nothing), rows of its own on the debrief (`rows()`).
`src/mission-hunters.js`: enemy flights that are after somebody else until the player takes them on, and `goHome(e, x, z)`, which sends an enemy home as a badly hurt one goes (the news `'driven'` when he has left).

### The five of round 33: what they share (`src/mission-north.js`, `src/mission-north-look.js`)

- `NorthJob`: the bones of a class (`place(u, v)` a place in the player's own lap of the world, `puff`, `lay` for marks, `begin(run)` true as a part begins, `see(dt)` what it has to draw). `look: 'front' | 'boats' | 'wall' | 'pack'` in a mission's data says which drawing of `mission-north-look.js` it wants: made as the briefing is read (`readyNorth`), put into the picture by `tell.north(m)`, taken away by `release()`.
  Ice, rock and snow are drawn in the land's own material (taken from the mesh called `icebergs`): lit and coloured as what they stand on. The pack ice is the drift ice's shader with a lane cut in it (`uLane`, `uShut`).
- *Targets without a picture*: the slabs of ice and the lips of snow are ground targets whose `kind` ('ice', 'snow') has no mesh in `src/sites.js`; what is seen of them is the drawing. `k.shy` returning 0 is what cannot be locked: the guns under the rock, the snow over the village.
- *Things theirs go for that are no aircraft* (boats, lorries, the quay): friends in nobody's list, as the Morrow is in Long Swell (`hp` a million, put back after every hit: what counts is that there was one). They need a real friend in the sky, or enemies look for nobody but him (Candle Bay has Ember Two for it; in The Cornice the hunters are kept on them by `Hunters` alone).
- `again()` on a class: its own place to begin from after he was shot down (Following Sea and Under the Ice: over the water of the Sound, pointing along it).
- **White Silence** (`mission-silence.js`): three of six `spots` hold a post, the rest only wind, other ones each time. Within `near` metres and under `low` over the ground the snow comes off, and only then is there anything to lock. What he can see from where he is gets a mark ('Something'), true or not; until there is one, 'Search here' says which way. `ears`: how fast the bar fills with speed and burner within `reach`; full, one of the two patrols (`rounds`) is called; they also come if they see him within `eyes`. Whoever finds nothing for `tells[0]` seconds is shown the nearest by Evensong ('Smoke', and from then on he need not go over it as near or as low), each further one `tells[1]` after the last. `thin`: a post has so much of a radar's armour: finding it was the work.
- **Icebreaker** (`mission-icebreaker.js`): her armour is `armour` times a common icebreaker's; hit from behind (30 degrees and more abaft the beam) it counts twice; hurt, she is slower, so every hit is time won. After ninety seconds her plates are sprung: every hit goes deeper, the more the longer it takes. `left` metres to open water, then it is lost. Sunk, the lane closes from its far end and the five are held one by one (`shut` seconds each) and stop firing.
- **Candle Bay** (`mission-candle.js`): `boats.left`: how far each still has to go. Flights with `town: true` go for the quay: a hit puts the lamps out for `dark` seconds (`game.scenery.north.lamps(on)`), and boats that see none stop. Two hits lose a boat, `tough` more the last. `wing`: how much of the time Ember Two may fire.
- **Under the Ice** (`mission-ice.js`): the marks go up the Sound turn by turn; three slabs at the front, `time` seconds until the boat is out (her bow shows in the last forty-five).
- **The Cornice** (`mission-cornice.js`): `lips` (where the snow hangs, what lies under it), `ROAD` and `THOLE` are in `src/north.js`, the village and the road in `src/north-built.js`. A lorry lost stops the rest for `halt` seconds, and nobody shells them while they stand. The snow takes six seconds to come down. Snow on the village loses the mission; it cannot be locked, so nobody does it with a missile.
- `node tools/missionnorthtest.node.mjs [land]`: do the places fit the land (lanes among the icebergs, level snow, the road's slope, water under the boats), are the shapes cheap, do the five keep their rules. `LIST=./northshots.mjs PICK=the-cornice,candle-bay node tools/missionact2test.chrome.mjs 844 390 shots`: pictures of each mission's best moment.

### Long Swell (`src/mission-swell.js`)

- *The Morrow can be hit.* The fight has no ship of ours to shoot at, so `deck` is a friend that is in nobody's list: enemy jets get it as `e.prey`, their missiles come down on her deck, and each hit is a `leak`. `decoys` is the share of missiles that miss. Enemy jets keep to a `prey` only while there is a friend in the sky, which Ember Two and Three see to.
- *Three tenders* (cargo ships with a name and tag of their own) send a flight every `every` seconds, one after another; with one gone it takes 1.3 times as long, with two 2.2. They have `all` flights in them, so holding out ends too. Ember Two and Three circle her and hold up what they can (`wings`: how often they may fire).
- With the last tender gone everybody still up goes home; 600 points for each who gets there (`MERCY` in `mission-hunters.js`: a little more than for shooting one down), and nothing for one shot on his way (a row of its own takes it back). Then three aces who come for Ember Two, who always goes down (his parachute is the fight's own).
- *Hit, she is harder to hit* (round 21, `_screen`): 0.11 more of the missiles miss her after every hit, and at the third she says she is laying smoke. Without it the slow stand-in lost her four times in five even on Normal. On Hard nine in ten of the missiles that struck *him* were the warships':
  they fire 2.6 times as seldom as others there (`calm`; 2 on Normal, 1.6 on Easy), and he may be shot down once more (`lives: 5`). Now he wins about eight in ten on Hard (eleven of fourteen), and always on Normal.
- *Left alone* (round 22, `_alone`): 100 s after he last did anything for her (a hit on a ship, an enemy shot down, a lock) her decoys and her two wingmen begin to run dry, and 130 s later there is nothing left of them: she is lost in some five minutes. No stand-in that plays, slow or not, ever comes to it (`worth` stays 1; the test looks).
### Small Light (`src/mission-light.js`)

- *By ear*: `hear()` is how well the beacon is heard, by distance and by how straight the nose points at it; the beeps' pace and pitch, and the bar. The raft is at one of six places, another each time. It is found within 1,100 m, ahead of him, with no more mist between than lets a lamp through (`cloudBetween` 2; the mist lies from 50 to 200 m: he sees it from right above or from under, late from inside). Two helicopters go straight for it: they lose him the mission if they are over it for twelve seconds, and show the way to whoever cannot find it.
- *Drover* is a friend flown by `src/mission-drover.js` (`FlyingBoat`): `glide(s)` down to the water, `stage` 'in', 'sat' (34 s), 'run', 'up', 'gone'. On the water he is a sitting duck: helicopters within 900 m take 13 off him every second and a half. `armour` is the lever: 520 on Normal.
- *Slow and on Hard* (round 22): as Drover lifts off, all but two of those still after him turn for home (`_calledOff`; Evensong has talked them out of it), and under a third of his armour a hit costs him half. Both only once he has shot down one of them (`helped`): whoever covers nobody still loses him. The slow stand-in lost him three times in five, now he wins (five of five).
- `src/mission-raft.js`: the raft and the green dye on the water, two draw calls, made as the mission begins.
### Following Sea (`src/mission-follow.js`)

- *The courier* is a friend flown along `LINE` (metres from the middle of Hoarfell; `WAY` the same in the world's: from the sea off Kiln Head to the north cliffs of Hoarfell, down its west coast, round the icebergs, up the Long Sound, over the pass at its head and down to the harbour under the east wall; 59 km, some four minutes). From `WALLS` on it keeps to the middle and swings less. A friend, so nothing locks on to it and the gun that fires itself leaves it alone; `home: true`, so no enemy goes for it.
- *What it knows* (`m1`, the bar): it looks round for five seconds every `looks` seconds, wings rocking, `warn` seconds after the notice. Seen then costs by how near he is and how high (`high`: low on the water he is a third as easy to see); in cloud or behind land (`combat.hidden`), or over 3,600 m off, nothing. Nearer than 800 m it knows all the time; firing anything within 6 km adds 0.45. Full: it saw something (-700, `chances` of them).
- *Lost* for 16 s over 5,600 m: gone. The two fighters who join it fly by `e.k.own` and are fighters again (`_alarm`) the moment it or they see him, or he touches one.
- *It turns back for a look* (round 21, `_doubt`; `back` 0 to 4): thirteen seconds into the last leg Sundial says so, 3.5 s later it turns right round in five, comes back over the place two kilometres behind it with its light on, passes, and turns round again. It looks ahead of itself then, hard, whoever is under 90 m over the sea is part of it.
  Its other looks, "too close" and "losing it" rest until it has settled. 600 points for having been taken for weather. The stand-in `'proud'` stays high and is as good as seen.
- *Under the front* (round 21's sky, looked at in round 22): its line lies right for the story at Hoarfell too (the wall stands twelve kilometres north-east of the country). It flies into the storm half a minute after the start, is in rain and cloud for the first leg, and comes out of it before the north cliffs into a clear evening: from there on there is no cloud to hide in, only the water and the distance.
- It may notice him twice on Hard, as on Normal (round 23; it was once, and the fair stand-in lost there every time, at the moment it turns back to look).
- Points: the share of the time spent 800 to 2,200 m behind (30 a percent; half of that out to 3,200 m) and 1,500 for never having been noticed.
### Lights Out (`src/mission-raid.js`)

- *Under Hoarfell's east wall* (`HAVEN` in `src/north.js`: under Cleftmoor until round 33) a strip of shore a hundred metres wide lies under four to six hundred metres of rock, with a beach south of it: the hulls lie before the strip, the power house (a `fuel` site with a name of its own) on the beach at metres (-2200, 1920) from the goal, two warships at anchor outside. Following Sea ends over the same place (`ANCHORAGE` there).
- *The lamps* are `Searchlights` with longer reach and ears: each sweeps, leans toward where he can be heard (`loud`: speed, and the burner most of all), and stays with him once he has crossed it, as fast as it can turn (0.52 rad/s). Everything that shoots sleeps (`sleep`, `wake` of the low runs) until three seconds before the light last left him.
  With the power house gone, four of the six are out; the warships carry the other two. A lamp can be shot out with the gun. *Nothing can be locked in the dark from more than 2,200 m* (`shy`): that is what brings him in under them.
- *The harbour itself* (`src/harbour.js`: docks round the two hulls, cranes, quay, mole), laid round the numbers in `LIGHTSOUT.raid`: move one and tell them. `game.scenery.harbour.power(false)` as the power house falls.
- *Drover* sits at the mole for 30 s (`src/mission-drover.js`, which Small Light flies too). Evensong comes out with him, and the cat. Points: 2,000 less 60 for every second in the light.
- `src/mission-lamps.js` draws the beams: one draw call, 168 triangles.
### Evensong (`src/mission-last.js`, `src/mission-longnight.js`), and the boss of the act

- *The bombers* are the ordinary rules (`protect`, three through lose it). Then sixteen to twenty of theirs come in flights (`sends`), and every few seconds Evensong talks one round (`_turn`: the furthest from him, not the one he has a lock on; 7.5 s apart, 0.6 s less for each who has gone).
  A leaving jet shot down by him (not by a wingman) keeps everybody else for 18 s. It is worth nothing either (`shotLeaving`), and one who gets home is worth 600. The part is over when nobody is left who has not gone, been sent, or fallen.
- *The omen* (part three, `last.omen` seconds): the sky is empty, the stars go out in a row, something hums. The class calls `game.boss?.omen?.(k)` each frame, k from 0 to 1; what is made of it is the stage's (`docs/BOSSES.md`).
- *The Long Night* (round 33; until then the Commodore came in an aircraft of his own): his airship, the boss. `LongNight` is a `Hunt` (`mission-fortress.js`) that is never hidden: she comes down from `night.high` to `night.y` and turns over open sea five to eight km off the town (`night.route`). Her parts are counted by the rules' own objectives: gun decks (`parts`: turret, launcher, radar), engines, the heart (`core`), her fall (`clear`).
  `combat.longnight` and `combat.spawnLongNight` where the fight has her, the Nightwharf in her place where it has not. `night.soft` is each kind of part's share of the usual armour. A checkpoint at every step: `keep().night` is the Hunt's own.
  A step that takes him over 75 s (110 on Hard) is not all his own work: Ember Two and Three go in too, and what is left of it wears thin until one more hit of his is enough (`_wear`).
  The missions' side takes a ship that a class brings itself by `tell.hunt(h)`; the briefing says nothing of her (`plan: false`), only "whatever the Commodore has left".
- *The guard*: one to three aces come with her. Up to two rivals he has beaten join him for them (`OLD`: Old Seven, Magpie, Wren, Tollgate, in that order; `tell.beaten()`), in their own aircraft.
- Evensong tries to talk him down to the last; when she falls he asks for a heading and takes her clear of the town. It is night with northern lights until then, and dawn 40 s later. The chest of papers in the last part is what the third act begins with.
- The act has a closing screen of its own (`showEnd(2)`, `CLOSING2`), from the last debrief and from "Campaign report" on the list.
- `node tools/missionmomenttest.node.mjs [first|field|thorn|rail|powder|lamp|straggler|wedge|struck|twin|gate]` (round 22, twenty seconds): each moment and each rival's trick by itself.
- `tools/missionshots.mjs` is a list of pictures as steps; `node tools/missionshots.node.mjs [picture number]` plays it on the real page in plain Node (does every moment come, does every camera look at something), and `missionact2test.chrome.mjs 640 300 shots` takes them (`FROM=48`: from that picture on).
- `node tools/missionwords.node.mjs [mission|all] [level] [dice] [sharp|fair|slow]` (round 21): what the radio says in a mission, as it falls in a real flight, with the real radio and the recordings' lengths; names every line dropped, cut short, or begun over four seconds late. `TOASTS=1`: the notices too. A notice may have a `wait` and a `ttl` for its line.
- `node tools/missionact2test.chrome.mjs 640 300 moments`: pictures of round 21's moments only.
- `node tools/missionact2whole.node.mjs small-light` flies one from its briefing to the landing on the real page, in Node (a quarter of an hour); `missionact2test.chrome.mjs` takes the pictures (`shots/a2.jpg`).
- `node tools/missionact2test.node.mjs [level] [flights] [show]` flies the five of round 20, both ways, alone, slow, and from checkpoints (`PART=evensong`: one mission's checks); `ONLY=small-light:7` one flight of any of the ten (`BY=slow`). `tools/missionranks.node.mjs` knows them too.

## Act three (rounds 33 and 34)

Ten missions over the desert, 21 to 30: "The Cinnabar" (docs/AREAS.md has the country, its map and the story). `ACT_THREE`, `JOBS_THREE` and `CLOSING3` in `src/mission-act3.js`, one file a mission, the radio in `src/mission-lines-3.js` (packs 31 to 40;
a: Sundial, v: Evensong, t: Tamarisk Lead, q: the Quartermaster, w: Ember Two, c: the courier; the words' `how` goes to the studio with them). Everything is `area: 'desert'`; the goal is one of the desert's own places; places in the data are written as they are on the map, metres from the country's middle,
and turned into metres from the goal by `at('Ninewells')(x, z)`. A mission carries its own `medal` and `plan` (the briefing's table, the form of `PLANS`).

| | Name, place, sky | Kind | What is new in his hands |
| --- | --- | --- | --- |
| 21 | **Landfall**, Kettle Point, dawn | Strike | The guns look up at Tamarisk for a quarter of a minute at a time: that is when he goes in (`Landfall._look`: `sleep` and `wake`) |
| 22 | **Ninewells**, noon | Strike | Not breaking it: what goes off within 80 m of a derrick sets it alight, his own missiles too (`Wells._watch`; a word before he fires, `_warn`); a well that burns stands a kilometre high in smoke (`glow`); lorries that come to burn the rest |
| 23 | **Dust Devil**, north of Cairn Ridge, dust | Chase | In and out of a storm that travels with the column: a bar of swallowed dust, marks where Evensong heard them, nothing seen from further than 1,250 m but the smear of their lamps (`glow`). Then a second column without lamps: only the lightning shows it, for three seconds (`_bolt`) |
| 24 | **The Red Stair**, overcast | Low run | Following somebody round the bends of a canyon; under the arch; the radar on the ridge |
| 25 | **Salt and Glass**, the Saltglass, noon | Dogfight | Which of the marks is real: no tone, no dust, gone when near, never over 850 m; at last one of him between four of heat (`_chief`) |
| 26 | **Caravan**, the Long Dunes, dusk | Escort | Dust over a ridge nine seconds before what makes it; gun lorries that run beside the caravan; the last lorry sticks in the sand and he has two places to be in (`bog`) |
| 27 | **The Organ**, dawn | Chase | Cutting corners between forty pillars; then forty seconds over Tamarisk on the ground |
| 28 | **Tamar by Night**, Fort Tamar, night | Hold-out | Locks only near, or in the light of the town's flares, which is true light on the sand and the roofs (`_burn` lends the fourth of `moment.blasts`); two sides at once |
| 29 | **The Quartermaster**, the Saltglass, dusk into night | Rival's battle | He counts his reserve down on the radio; half of it goes home; the one aircraft that must not be shot down |
| 30 | **Old Patience**, the Saltglass, dawn | The act's boss | A town of a thousand metres on sixteen tracks, taken apart from outside inward, against its own walking pace |

### Old Patience, the act's boss

Every number of hers is in one table, `OLD`, at the top of `src/landship.js`; where her fifteen parts stand is `PARTS` in `src/landship-shape.js`, in that file's own metres (360 long): in the world she is `GROWN` = 2.8 times that, a thousand metres long and 266 high (`scale`, docs/STAGE.md), and what is made for people is drawn `MAN` = half as large there, so that it is not large in the world.
`node --import ./tools/bossshare.mjs tools/sandstest.node.mjs normal 2 old-patience` says what share of his picture she takes in the middle of a fight: 26 %.
Three steps, each a phase with `boss: true`: her four turrets and two cranes; the two engine houses, each behind two armour plates that a standing crane hangs up again; the furnace between the chimneys, behind doors that open while the main gun cools. **What can be hit now carries a red lamp that beats slowly, white and quick while she is weak** (`glow`); there is no small square on any part (`e.box = 0`), only the box on the one he has chosen.
*The great blow:* the main gun gathers light for five seconds. For 2.7 of them it follows him, then it stands still; a band of light with two borders lies on the salt where it will go (`GroundLine` in `src/landship-look.js`), broad at first and closing in. Then everything within 110 m of that line burns, in the air as on the ground, for a second and a half. It cannot look behind her, nor down along her flank. While it cools (13 s) her guns are silent and what strikes her does 1.8 times as much: that is the time to go in.
*Her coming:* he starts 7 km to the west-south-west of her, low, with the sun coming up a little to the right of her: she shows him her whole side, black against the light, and goes to the left. For nine seconds (`SEEN`) she is a hill with lamps on it: `Landship.veil(true)` (no lock, no marks, "Unknown" on the display) while the mission calls `game.boss.omen`; then `Landship.show(true)`: the film of her, her name, the wide bar, the parts to hit. From a checkpoint `show(false)`. What the stage (`src/boss.js`) needs to know of her is `STAGE` in `src/landship.js`.
*For the eye to measure her by:* sixteen sheds of her own yard stand before her bow and she goes over them in the first minute (`_yard`, `Life.shed`, `Life.crush`); six lorries run beside her and flee as soon as something falls off her (`_beside`); men.
*Nobody is at it for ten minutes:* after a minute and a half what strikes her does more and more (`L.worn`, up to five times), her great gun takes longer, and after 80 to 115 seconds Tamarisk come (`_old`): they fly round and round her, twelve seconds of every twenty-two her guns look up at them (`L.looks`) and leave him alone, and each time they let something fall that takes half of a part. They finish nothing, but for a gun or a plate once 200 s are gone.
*The furnace:* when both engines are gone she gathers for one more blow (`rage`, five seconds later), and her doors open as the gun cools: 25 s, or if he keeps out of the gun's sight, after a while of themselves.
Left alone she is over the salt in some twelve minutes and the mission is lost (`town`). Every metre she did not walk is worth 0.8 points. Her shadow, tracks and dust are the great land's (`game.areas.up.giant`, docs/AREAS.md); without it she draws a dust of her own. News: 'patience:*' (the head of `src/landship.js`).

### The second time (round 34)

A mission of this act that has been won is not the same the next time (`src/sand-again.js`): another hour of the day, the same guns in other places, a third helicopter, the column in two halves, the courier the other way round, Old Patience by night. `AGAIN` has the changes of each, one after another and then the first again; `vary(m)` puts them into the mission's own data as the briefing is opened or the flight begun (two calls in `src/missions.js`), so the page, the table and the flight read the same; the class asks `m.again` for what is its own. It goes by how often he has won it (the store's `sands-won`): who lost gets the same again, for what he has learned still counts.
`ASKS` there is what an S asks of him, in a few words: the briefing says it with the points it takes.

### What they share

- `Sand` (`src/mission-sand.js`): the base of every class: `begin(part)`, `step(dt, part, run)`, `points(put, part)` for the marks, `come(n, kind, x, z, height, to)` sends a flight in from a place, `once(key)` says a line once a mission, `after3(s, fn)`, `home(e, x, z)` lets one go (600 points when he is gone, nothing for one shot on his way), `shoot(from, at)` tracer that is only seen, `valley(points)` the middle of a canyon as it really lies.
- `src/tamarisk.js`: the three old aircraft: friends in a shape of their own (`src/tamarisk-shape.js`), 150 m/s, 30 to 300 m over the ground, flown along a way or round a place; `fight()` hands them over to the fight's own pilots (nobody asks for that yet).
- `src/rides.js`: lorries, tank lorries, gun lorries. Theirs are ground targets of the fight (twelve places, wrecks included) with a `k` of their own that are moved along a `Road`, or by `r.drive`; ours are friends in nobody's list, as the Morrow is in Long Swell. A kill of one is told to `update(dt, lost)`: the rules never hear of it, so its points are a row of the class's own.
- `src/sand-life.js`, `this.life` in every class of theirs: men who get out and run (`run(place, how many, from)`), fuel that burns along a line and sets alight whoever stands on it (`line`), sheds (`shed`, `crush`). `Sand._posts` lets them run from every gun, radar and tank of the mission's that goes up, and out of a tank the fuel burns on to the next. Nothing of it can be hit or scored. One draw call for the men, one for the sheds, one for all shadows on the ground (a flat shape that looks down, so that no sun falls on it, in the ground's own colour: `toneOf`).
- A lorry that is hit frightens its column (`Rides._panic`): those near it leave the road, some stop, and after a while they find it again; the fuel of a tank lorry burns back along the road under those behind it. `steady: true` keeps one on its road. `Rides.bog(r, s)` sticks one in the sand. `Rides.glow` draws their lamps.
- `glow(S, cam, now)` of a class: what of it burns or shines, each frame, with the fight's own sprites (`also` in `src/scars.js`).
- `src/landship.js`: Old Patience. She takes the cruiser's place in the fight (`C.cruiser`) and the cruiser's and the submarine's places for parts while she is there (`take`, `off`), so `src/combat.js` knows nothing of her. An engine is `alive` only while both its plates are off, the furnace only while its doors stand open; `lostE` says which engines are gone.
- What draws them is `src/act3-show.js`, fetched with the briefing (`behind('act3')`), and made there step by step.
- *New in the rules:* a low run may set its radars' `beam` (`low.beam: { high, reach }`); `tell.scenery()` for a mission's class.
- *Asked of the country:* `game.scenery.dust.wall({ x, z, dx, dz, half, long, high })` each frame and `.off()` (Dust Devil): where the storm stands. The rules of what is seen in it are the mission's own.

### Flying them in Node

`node tools/sandstest.node.mjs [easy|normal|hard] [flights] [mission,mission or all] [show]`: every mission by three stand-ins (`tools/sandspilots.mjs`), and left alone, over the desert's own heights (`tools/sandsland.mjs`: `src/areas/desert.js`, or a rough one while that is missing); its data, its plan, its lines, what was never heard, what is left behind. `DICE=7 BY=slow HOW=careless` tells one flight in full; `AGAIN=1` flies them as they are the second time.
`ONLY=22,29 node tools/sandsdry.node.mjs` plays the steps of `tools/sandsshots.mjs` on the real page with nothing drawn; `shot.sh 280 env ONLY=22,29 node tools/sandsreal.chrome.mjs` takes their pictures (`shots/a3.jpg`) and says what each cost; `EYES=all` in place of ONLY: what he sees himself in each, at seven, 27 and 53 seconds; `AGAIN=1`: the second time. `node tools/sandview.mjs shots/x.png patience|tamarisk|rides|pieces` draws the act's own shapes without a browser.

## Act four (round 35, in the making)

Ten missions over the Thousand Mouths, 31 to 40 (docs/AREAS.md has the country and its story). `ACT_FOUR`, `JOBS_FOUR` and `CLOSING4` in `src/mission-act4.js`, one file a mission, the radio in `src/mission-lines-4.js` (packs 41 to 50; a: Sundial, v: Evensong, s: Stilt, h: the Harbourmaster, l: Lacquer, i: Whistler, d: Drover, w: Ember Two, x: Ember Three).
**Nobody reaches it yet and nobody pays for it**: in `ACTS` it is `ready: false` with no missions, and nothing of it is fetched. `rough(4)` in `src/acts.js` brings it: `?rough&area=delta` in the address does that, and then `game.missions.start('brown-water')`. The file puts its lines, speakers and classes among the others by itself.
To make it live: the ten have to be on the lists before anybody opens one (name, place, blurb, medal, kind, ranks), and their classes only with a briefing: a small file of the ten cards at the start, and `rough` awaited where a briefing opens (`showBrief`, `start`).

| | Name, place, sky | Kind | What is new in his hands |
| --- | --- | --- | --- |
| 31 | **Brown Water**, the western mouths, dawn | Hunt | Low and close past a boat: his wind takes its nets off, and he sees who it is before he shoots. Two fishermen tied to a barge: the tug, a moment for the knots, the barge |
| 32 | **Under the Edge**, the Amber, noon | Low run | Between the trees where nobody sees him; ropes to go under or over, herons to keep away from; a camera: up, nose on it, hold it still, down again |
| 33 | **Cutgrass**, warm rain | Chase | Following without being seen: down on to the trees each time the transport leans over to look behind it; then forty seconds of open nets |
| 34 | **The Teeth**, white haze | Dogfight | Hiding: over the stones they see him and come out behind him, between them they lose him and one comes out to look. Birds say where somebody waits |
| 35 | **Sea Fire**, night, no moon | Night raid | Wakes that glow, flares as lamps, one wake that is thin because it carries people; and a line drawn on the sea for Drover, by flying low over it |

What 31 to 35 share:
- `src/mission-delta.js`: `Reed`, the base of every class of the act (it is `Sand` with `this.eyes`, `this.word`, `this.thing(name)`: what RIVER put on `game.scenery`, or null); `at('Cutgrass')(x, z)`; `river('The Amber', goal, { from, to })`: a river as a line of points, led round its islands; `Road` to go along it.
- **`src/unseen.js`: seen or not seen over the edge of the trees.** Its head says how it is asked, `EDGE` has the numbers. `bar: 'Seen', barOnly: true` in a mission's data shows it on the readout; the eyes lie as rings on the round radar (`drawBeams` in missions.js).
- `src/river-run.js`: flying between the trees. Over a river the jet comes down to 14 m (over land it is held 40 m up), the trees hold it off sideways and turn its nose along the river, their touch costs 2 to 9 (`rub.soft`, src/scrape.js), and just before a bank the river takes him round a little by itself. Laid by bring.js over every country with `AREA.water` and `AREA.river`.
- `src/mouths-boats.js`: boats: innocent ones, that can be hurt by what goes off near them, and the Charter's, that are the fight's own ground targets with a place that moves. RIVER draws them.
- `src/mouths-show.js`: the finder and its three prints (true pictures out of the canvas), and the band of light on the sea. Fetched as 32 or 35 begins.
- `job.word` beside the bar of the readout, `job.high` makes its height red.

Flying them in Node: `node tools/mouthstest.node.mjs [easy|normal|hard] [flights] [mission,... | mouths | veil | all] [show] [points]`, one flight in full with `DICE=7 BY=slow HOW=careless` (LIMIT: seconds). The stand-ins: `tools/mouthspilots.mjs`, `mouthsown.mjs`, `veilpilots.mjs`. `tools/mouthsriver.node.mjs` (the whole Amber up and down between the trees), `tools/mouthsunseen.node.mjs`. Pictures: `shot.sh 280 env ONLY=31,32 node tools/mouthsreal.chrome.mjs` (`shots/a4.jpg`, steps in `tools/mouthsshots.mjs`).

## Act five (round 36)

Ten missions in the high mountains, 41 to 50: docs/PEAKS-MISSIONS.md; the country and its story: docs/AREAS.md.

## The jammer and the gunship (round 11)

A jammer comes with the second flight of Cold Morning (it hides the two fighters, never the ground targets) and a gunship waits low on the transports' way in the second part of
Slow Freight. 800 and 1,200 points (`POINTS`). Both are also rules of the daily sortie, where the fight has the kind.

## The daily sortie (round 10)

The briefing shows the last seven days, a square a day with the rank it was won with (`weekOf`; the record's `log`, a week long), and the longest run.


`dailyFor(key)` makes a mission from the date (`dayKey()`, the player's own calendar): a job (sweep, bombers, convoy, strike, hold), a place, a sky, a name and one
rule (`TWISTS`): guns and rockets only, no flares, one load of missiles, low fuel (a clock), one life, aces, and a gunship, a jammer or helicopters over the base when `game.arsenal.kinds` has them.
Round 22: *one life* pays double the first win (by itself it was the dull one); *Two of ours* (two friends with fighters on their tails cross his nose; saved they fly with him for 45 s, 350 points each: `Day` in `mission-moments.js`) and *Skimmer* (one at 0.62 of its armour, 28 s in). A rule may have `from`, the first day it can come up, so that a new one does not change the sortie somebody has begun today.
Its id is `'daily'`; it goes through `MissionRun`, the readout and the debrief as any mission, but never into the campaign's record. `holdRule` in
`missions.js` keeps the player to the rule every frame. Changing the order of anything in `mission-daily.js` changes every day's sortie: harmless, but two
players on different versions would fly different ones. `?day=2026-12-31` flies another day's.
- Kept under `game.store` key `daily`: `{ day, best, rank, time, level, tries, won, last, streak, longest, days }`. The first win of a day pays
  300 credits and 100 for each day running (up to 1,000 in all) on top of what the hangar pays for a won mission.
- `game.missions.daily`: `{ mission, key, today, streak, longest, days }`; `game.missions.start('daily')`; `'mission:end'` carries `daily` (the date, or null).
- On screen it is the first row of the campaign list (`data-daily`, not `data-mission`, so nothing that counts missions counts it).

## The escort (Mission 8, round 9)

Three transports (the Broadleaf's far-off shape in the friends' paint) cross 32.6 km of sea to Harrow at 160 m/s:
3:24, in three parts, each a phase with `{ type: 'escort', to }` (`to`: the share of the way at which it is over).
Data: `convoy: { n, aircraft, from, to, speed, height, armour }`, metres from the goal. Each part sends two to four
flights from different sides on set times (never early: the transports set the pace). The count on the readout is the
time until they are across; "Transports 3/3" takes the place of the bombers-through line. Losing all three loses it
(`why: 'convoy'`); each one across is worth 1,200 (`SCORE.ward`; row "Transports across"), and the S (15,400) is just
out of reach with one lost (15,100 at most, gun kills apart).

- *How they fly.* They are the fight's own friends (`combat.spawnFriends`, so drawn, hit, smoking, ringed on the
  display and shot down as any friend), with `f.pilot` set: `combat._friend` hands the step to it. `Convoy._fly` steers
  each for a point 2,600 m ahead of its place in a loose V (`Line`) through the fight's own `_fly` and `_wear`, and
  throws flares at a missile inside 1,300 m. One with a pilot takes no orders, never turns for home when hit, and the
  Wing button stays hidden. `release()` hands the four places back as they were (name, `k`).
- *Who goes for them.* A group with `by: 'convoy'` is placed by the lead transport (`side` degrees right of the way it
  is going, `run` metres off) and hunts: `Convoy.update` keeps `e.prey` on the nearest transport until the player has
  a lock building on that jet or hits it; then it is the player's for sixteen seconds (`ROUSED`). The ace of the last part has no `by`: he comes for the player.
- *Flown by the stand-ins.* The sharp one (fires on every lock): Easy 13,040 to 13,240 (A), Normal 15,800 to 16,800 (S), Hard
  20,375 to 21,000 (S), all three across. A slow one (half the stick, a missile every six or nine seconds), sixteen flights
  a level: won 15 of 16 on Easy (two transports across as a rule), 13 on Normal (one or two), 9 on Hard (one). Left alone,
  sixteen flights a level, all three transports were lost every time, on Normal as late as 3:21 of 3:24. The levers are
  `convoy.armour` (270; `easy` 230), `ROUSED` (16 s) and `BOLD` (40 s: an enemy nobody has troubled for that long fires twice as
  often). The armour is touchy: a missile takes about 29, so one hit more or less moves the slow pilot from 5 wins in 16 to 13.
  Nobody has flown it by hand.

## The low run (Mission 9, round 9)

33 km from the open sea past Lantern Atoll and between two radar platforms to the fuel in the cove behind Kiln Head, and
out past Gull Rocks. Three phases: `{ type: 'reach', within }`, `{ type: 'targets', kind: 'fuel' }`,
`{ type: 'escape', beyond }` (`facts.range` is the distance over the ground; the readout counts kilometres).

- *The radars* (`Watch`, `BEAM`). Over 150 m above the sea or the ground, a radar with a clear line finds the jet from
  up to 8 km (2.6 s; a quarter of that pace just over the height, all of it 150 m higher). Under it only one inside
  2,600 m sees it, and takes 3.5 to 6 s. Out of sight it forgets in 7 s. Land in the way hides the jet
  (`combat.landBetween`, asked four times a second for each radar in reach). Easy x0.7, Hard x1.35.
- *Posts.* Every ground target has a `post`; all sleep (`sleep(e)` swaps its `k` for one with no reach: the fight need
  know nothing). A radar that is sure wakes its own post, costs 800 (`SCORE.seen`) and sends a flight (`low.chase`,
  twice at most). Hitting anything of a post wakes it too, at no cost. The last phase has `wake: true`: all of them.
- *Shown.* The third line of the readout: the height (red over 150) and a bar for how sure they are. On the round radar a
  red ring round each radar still asleep: how near it sees a low jet (`drawBeams`, on the `'hud'` news). The mark is the
  next turn of the way in (`via`), then the depot, then the way out. Beeps rise as the bar fills.
- *Fair.* Shot down, the player is back 130 m over the sea with nobody looking for ten seconds. Flown mark to mark at 110 m
  the way in touches no beam (checked in Node on the real islands).
- *Score.* 1,500 for reaching the cove unseen, 400 for each fuel tank, 200 for anything else on the ground (`worth`), par 4:00.
  The stand-in at 110 m: 2:01 to 2:06, never seen, 5,870 to 5,890 on Normal (S 5,500), 4,696 to 4,712 on Easy (A), 7,300 on Hard (S).
  At 400 m: found four times, 1,000 to 1,200 points (C). Nobody has flown it by hand.
- *Music.* `game.sound.setMood?.('low')` until something is awake, then null. Any phase may name a `mood` (Long Shadows' leader: `'boss'`).

## Checkpoints (round 9)

Missions with `checkpoints: true` (4 to 10) note how things stood as each phase after the first began, and inside a long
phase at each of its `checks` (Midnight Hold: 90 s). `run.checkpoint` is `{ id, phase, at, tally, keep }`: the score so far,
and what the page wants back (`io.keep`: the ground targets still standing, the posts awake, the transports and their
armour). Lost past one, the debrief's main button is "From the checkpoint" (`#db-from`), with "From the start" beside it.
It starts `{ mode: 'mission', mission, from: checkpoint }`: score, time and damage carry on, the lives are fresh, transports are
patched up to 60%, and the rank is an A at best (`resumed`). Where the jet starts: the phase's `at`, else the mission's
own start. The debrief also shows "Tries": flights since the game was opened, or since the mission was last won.

## The end of the campaign

The win that clears the last mission still open finishes the campaign, whichever it is: the debrief's main button is then
"Campaign report".

`campaign(missions, saved)` in `mission-logic.js` sums the record up: `{ done, cleared, missions, score, time, ranks,
rank, rows }` (`score` the best scores added up, `time` the quickest wins, `rank` the lowest rank of them all, so
an S overall means an S everywhere). `game.missions.campaign` gives the same to the other parts. When a win clears
the last mission still uncleared, the news `'campaign:done'` goes out once with `{ missions, score, time, rank }`
(after that flight's `'mission:end'`). The closing screen is the sheet `#mission-end`: Sundial's closing words
(`CLOSING` in `mission-lines.js`), the overall rank, the totals, a line for every mission, and Main menu. It is
reached from the last debrief and, once the campaign is done, from "Campaign report" on the mission list, which
also says "Complete · 9 missions cleared" above its title.

**"Fly it again on Hard" (round 7).** The record keeps the hardest level each mission has been won at (`level`
on its entry; one kept before this was noted counts as Normal's), `campaign().level` is the easiest of those once
every mission is cleared, and when that is `'normal'` the report shows a third button, `#end-hard`: it sets the
level to Hard through `game.arsenal.setLevel('hard')` (kept, as when it is set in the menu) and opens the list of
missions. Checked in Node (`missiontest.node.mjs`); the button has not been seen in a browser.

## Friends (round 6)

Friendly aircraft are the arsenal's (`combat.spawnFriends`, docs/ARSENAL.md "Friends"). A phase asks for them in
its data: `friends: { n, at, bearing, distance, height, hold, most, stay, toast, say, gone }`. `MissionRun` sends
them once, `at` seconds into the phase (`io.friends`, which returns how many came: a fight with none to send says
nothing and the mission is flown without them); `missions.js` keeps the ones it sent in `game.missions.friends`.

- **Midnight Hold**: the relief flight is seen to arrive. Two friends are sent 165 seconds into the hold from
  5.2 km ahead and a little right ("Relief flight in sight", Sundial's `m5Sight`), fly in and fight for the last
  quarter of a minute, and are in the sky as "Relief flight on station" ends it. The hold is won by staying in the
  air for three minutes, as before: nothing they do changes that.
- **Long Shadows**: two wingmen for the leader's flight only (`at: 4`, 320 m off at 28 degrees right, in
  formation; `wJoin`). `most: 2`: after two kills between them they turn for home (`io.friendsHome` sets each
  friend's own `home`, the state the fight gives one that is hit hard; notice `gone`, Sundial's `m7Alone`). The three
  aces before that are the player's alone. The ranks were lowered by about 1,400 (S 12,000, A 10,200, B 8,400)
  because the two kills the wingmen take are worth nothing to the player.
- **Salt Road (round 7): a pair goes in on the first convoy.** Five seconds into the first convoy two friends are
  sent from 2.4 km ahead, after the ships (`after: 'ships'`, `spread: 480` when the arsenal has it): the warship
  fires on them. `most: 1`: after one sinking between them they are sent home (`combat.sendHome(friend)` when it is
  there, `home = true` otherwise). What a friend destroys is counted by what it was (`e.ship`, `e.site`), never by
  how: a ship sunk or a site wrecked, off the objective's count, worth nothing to the player (`friendSunk`,
  `friendWrecks` on the result and on `'mission:end'`; debrief rows "Sunk by friends" and "Destroyed by friends"
  worth 0). Left to the pair the mission is lost (proved in Node on all three levels): they sink one, the other
  ships get through. Its ranks are 800 lower (S 9,700, A 8,000, B 6,400) for the ship the player cannot score.
- (round 6) **Salt Road** was tried with a pair over both convoys (`stay: true` keeps friends on into the next phase) and
  left out: friends do not attack ships, the damage comes from the warships, and over five flights the stand-in
  scored 5,810 to 6,900 with them against 6,890 to 9,318 without, because they took one or two of the fighters.

**A friend's kill** reaches `onKill` as `'kill'` with `'friend'` for how. `MissionRun.kill('friend', kind)` takes
it off the phase's jets left (the readout's count moves, a `destroyAll` or `destroy` phase can finish) and adds to
`friendKills`; it is never a kill, points, a gun kill or anything toward the rank. The debrief shows "Shot down by
friends" with 0 points when there were any; `'mission:end'` carries `kills` (the player's) and `friendKills`.

**No mission is won by leaving it to the friends**, and the tests prove it three ways: in the rules
(`missiontest.node.mjs`: a pilot who stops firing once the wingmen have their share does not win), in the data (a
phase with wingmen and jets to shoot down must give `most`, at least three fewer than its jets), and flown with the
real fight (`missionflytest.node.mjs`: a pilot who does nothing never gets past the three aces and no friend comes;
one who beats the aces and then does nothing sees the wingmen take two and go home, and does not win).

## A campaign for each aircraft

The saved record keeps, beside each mission's overall best, a record for every aircraft that has cleared it:
`saved[id].by[aircraftId] = { name, rank, score, fast }` (`mergeBest` is given `craft: { id, name }`; the name is kept
so a list needs no table of aircraft). `listFor(missions, saved, aircraftId)` adds `mine` (`{ rank, time, score }`, or
null when that aircraft has not cleared the mission) to every row, and `game.missions.list` does so for the aircraft
being flown. A mission cleared before aircraft were noted counts for every aircraft. The mission list shows the
flown aircraft's own rank and time, with "Best S 1:36" under it when another aircraft has done better or this one
has not flown the mission ("New"), and its top line says whose ranks they are ("Ashwing: 3 of 9 cleared").
Missions still open by the overall record. `campaign()` gives `aircraft: [{ id, name, cleared, all }]`, the
furthest along first, and the closing screen says "All 9 flown in: ..." or which aircraft is closest.

## Proving flights

One short course for each aircraft, two minutes or less, that lets the player feel what the aircraft is for.
`src/mission-proving.js` holds the rules and the courses, `src/mission-gates.js` draws the gates in the world,
`src/missions.js` flies a course and shows its card. `courseFor(airframe)` picks the course from the aircraft's own
numbers, never its id: whichever of these it stands furthest above the first jet in (a tie, and the first jet
itself, gets the speed run). `fliesFor(airframe)` is the course it flies today: its own when built, or else the
built one it leans furthest toward.

| Course | For | Read from | The flight | Gold / silver / bronze | State |
| --- | --- | --- | --- | --- | --- |
| `dash`, Speed run | the fastest | `fly.top` | eight gates in a shallow zigzag from Kiln Head out past Gull Rocks, 15 km, noon | 26.6 / 31.5 / 39.5 s | built |
| `slalom`, Stack slalom | the tightest turner | `fly.turn` | ten gates 560 m apart, 300 m to each side, 340 m up over the sea stacks of The Tines, each 150 m wide, dawn | 43.1 / 47 / 60 s | built |
| `roll`, Knife edge | the lightest on the stick | `fly.roll` | ten gates 900 m apart in a shallow weave north of Kiln Head, each to be flown banked 50 degrees or more, dusk | 22.8 / 27 / 40 s | built |
| `range`, The range (medals of round 10: see below) | the one that carries the most and takes the most | `armour`, `missiles` | eighteen targets in a line: six ships at anchor on the run-in to Kiln Head (cargo and escorts in turn, 900 m apart), then twelve gun and missile sites on the island, all shooting back, overcast, one load of missiles | 190 / 240 / 320 s | built (round 7) |
| `strike`, Gun run | (nobody's: the range took its place) | `armour`, `special`, `gun` | six ground targets on Kiln Head, gun and rockets only | none | written, switched off, not one of the four (`ORDER`) |

Whose course is whose (the nine aircraft): speed run Ashwing and Longreach; slalom Switchback and Pennant; knife
edge Wishbone and Quickthorn; the range Bulwark, Ironbark and Broadleaf (round 7: every aircraft's own course is built).

**Round 8 (mends only, seen in a browser with `tools/missionseetest.chrome.mjs`).**
- *Names on the range.* Eighteen names lay on top of each other from the start. `nameNear()` in `src/missions.js`
  marks every target of a course `plain` except the nearest three and any within 2,500 m (`NAMED_REACH`); the
  arsenal's display (`src/arsenal.js`, one condition) draws a plain target's box with no name, unless it is the one
  chosen. The mark is taken off when a target is destroyed and when the flight ends (`unname()`). The distance
  figures under the boxes are the display's own and still pile up far off.
- *Medals at every level (round 9, in place of round 8's "no medal off Normal").* `COURSES.range.levels` holds the medal times
  and limit for Easy and Hard; `forLevel(course, level)` is the course as flown there, `CourseRun` uses it, and a flight
  eased on the way goes by the easier level. Best times are kept apart (`keyFor`: `range`, `range:easy`, `range:hard`).
  Stand-in, four flights each: Easy, gold 220: Bulwark 181 to 189, Ironbark 181 to 217, Broadleaf 191 to 196, and the first jet
  164 to 237 (gold in some); nobody else under 265. Hard, gold 520: Bulwark 359 to 398, Ironbark 389 to 486, Broadleaf 346 to
  512; nobody else under 528. **On Hard 125 to 184 s of a heavy's time is damage: measured before round 9's changes to the
  enemy's missiles were merged, so measure all three levels again** (`missionrangetest.node.mjs all 4 easy|normal|hard`).
- *The opening words and a notice.* While the words are up the page carries `m-words`, which hides `#toast`
  (zone: missions); a notice asked for meanwhile (by anyone: an observer on `#toast` sees it) is shown from its
  beginning as the words come down (`wordsUp`, `wordsDown`). Sideways the words sit 8 px higher, clear of the
  hangar's "You fly" line; upright they go under the readout (`--gt` + 215 px), where they lay over it before.
- *Salt Road's pair.* Sent home with `combat.sendHome(f, { quiet: true })` when the phase has words of its own
  (`friends.gone`): otherwise the fight added a notice for each and the pilots called "I am hit". Those words come
  two seconds after the kill (`MissionRun._later`), because the fight's own "sunk" notice follows the kill at once
  and wrote over them.

**The range's medals, measured again (round 10, after the fair missiles of round 9).** Five flights each, slowest heavy, quickest of the others:
Easy 146 s, 136 s (first jet; the Longreach 140): gold 150, silver 200, bronze 320. Normal 182, 231: gold 190, silver 240, bronze 320. Hard 389, 419: gold 400,
silver 470, bronze 580. On Easy the first jet and the Longreach make gold too: there is too little armour to tell them from the heavies. The tables below are older.

**The range (round 7): the three heavy aircraft's course.** `COURSES.range` has `ships` (anchored where the data
puts them, x and z metres from the middle of the island named by `at`: the fight's own ships with no way on) as
well as `sites`; `aims(course)` counts both, and a target is counted when it is destroyed, whoever or whatever did
it. In hits it is 54 standard missiles' worth on Normal (an escort six, a cargo ship four, a site two: the fight
holds six ships and twelve sites, so 60 is the most there can be) and the stand-in spends 66 to 76 on it. `once:
true` is what makes it the heavies' course: one load of missiles for the whole flight (being shot down does not
hang new ones on the rails; `missions.js` holds `combat.player.ammo` down to what was left). The clock runs from
the start, `limit` (360 s) is on the seconds flown, and every point of damage taken adds `hurt` (0.2) seconds.
All nine aircraft, the stand-in of `tools/missionrangetest.node.mjs` (flies at the nearest target, slows right
down while it has missiles and a target in reach, fires whenever it has a lock, turns away at 600 m and comes round
from 3 km; dry, it strafes: off at 400 m, round from 2.2 km), six flights each, Normal:

| Aircraft | Missiles | Time, best to worst (s) | Dry at (s) | Medal |
| --- | --- | --- | --- | --- |
| Bulwark | 84 | 181.5 to 208.6 | never | Gold in all six |
| Ironbark | 72 | 168.5 to 227.0 | 130 to 147 in five, never in one | Gold in all six |
| Broadleaf | 96 | 195.8 to 232.9 | never | Gold in all six |
| Ashwing | 60 | 269.9 to 338.5 | 103 to 114 | Silver once, Bronze five times |
| Switchback | 48 | 352.4 to 442.1 | 83 to 86 | none |
| Longreach | 56 | 368.4 to 549.2 | 97 to 100 | none |
| Quickthorn | 44 | 404.1 to 493.0 | 75 to 77 | none |
| Wishbone | 40 | 497.6 to 539.8, out of time twice | 64 to 68 | none |
| Pennant | 36 | 507.9 to 559.9, out of time three times | 58 to 62 | none |

Gold (250 s) is 17 s over the slowest heavy flight and 20 s under the best flight of any other aircraft. Known
about it: it is long (three minutes and more) and rough: the stand-in is shot down twice even in a gold flight (40
to 80 s of every time above is damage), the times move 20 to 60 s with the dice, the level changes the targets'
armour (it was measured on Normal only), and nobody has flown it by hand.

**Every aircraft on every course** (round 6, the stand-in pilot with the flight model merged after round 5;
seconds, with the medal the times above give; "flat" is gates flown too flat at 3 s each):

| Aircraft | Its own course | Speed run | Stack slalom | Knife edge |
| --- | --- | --- | --- | --- |
| SF-26 Ashwing | speed run | 30.3 silver | 48.5 bronze | 36.0 (4 flat) bronze |
| Quickthorn | knife edge | 31.4 silver | 41.4 gold | 21.0 gold |
| Bulwark | gun run | 28.0 silver | 70.5 none | 61.5 (7 flat) none |
| Pennant | slalom | 35.4 bronze | 42.1 gold | 23.4 silver |
| Wishbone | knife edge | 32.7 bronze | 40.5 gold | 21.8 gold |
| Ironbark | gun run | 38.5 bronze | 52.7 bronze | 44.2 (6 flat) none |
| Longreach | speed run | 25.6 gold | out of time | 56.6 (7 flat) none |
| Switchback | slalom | 30.7 silver | 40.6 gold | 20.5 gold |
| Broadleaf | gun run | 32.9 bronze | out of time | 63.0 (6 flat) none |

Gold is the stand-in's time in the slower of the two aircraft a course is for, and a second (a second in hand for
a person): Longreach 25.6 (the Ashwing, the first jet, is the other and makes silver), Pennant 42.1, Wishbone
21.8. Silver on the speed run is set so the first jet makes it with a second in hand; on the two turning courses
it is out of the first jet's reach and bronze within it. Bronze on the speed run takes in the slowest of the nine.
Two things the table shows that are not as designed: the Switchback is now the quickest on the knife edge as well
as the slalom, and the Longreach and Broadleaf do not finish the slalom inside its 100 seconds with this pilot.

**The rules.** A gate course is `{ start, gates: [[x, y, z]], radius, limit, medals: { gold, silver, bronze } }`.
A gate is passed by coming within `radius` of it, in order; the clock starts at the first gate; out of time (or
90 s without reaching the first) is a flight not won. Every flight starts from the same place at the same speed
(280 m/s). The knife edge adds `bank` and `penalty`: a gate counts the moment the jet is banked that far (either
way) inside it; flown right through too flat it is behind the jet all the same, three seconds go on the clock,
and a notice says so. `CourseRun` is one flight (`update(dt, pos, bank)`; `result` is `{ won, time, gates, faults,
medal }`).

**The medals** are set by flying, not by guessing: `tools/missionprovetest.node.mjs` flies each course with the
real jet and the real aircraft's numbers through the real `missions.js` (the table above; to measure all nine
again, loop `flyCourse` over `AIRFRAMES` for each course). The
stand-in points at the next gate, boosts when lined up, brakes when the gate is far off the nose; on the knife
edge it rolls for the gate after two tenths of a second before each gate and holds the jet on its side until the
gate is behind, which only a quick roller is over in time for. A person who rolls earlier can do better in a
slower-rolling aircraft: that is skill, and allowed. Sundial has a word at the end (`pGold`, `pDone`, `pLate` in
`mission-lines.js`: shown as words until recorded). To build another course: give its entry gates, fly it in the
test, set the medals from the times, and check the line from gate to gate stays 100 m clear of `heightAt`.

**The gates in the world** (`Gates` in `src/mission-gates.js`): one instanced mesh in the jet's scene
(`game.jet.scene`), a plain bright ring for each gate still to be flown, facing along the course. Unlit and
brighter than the sky's range, so they read at noon, dusk and night (seen in Chrome at all three). The next gate
is amber, the one after pale, the rest dim blue; a ring is never wider than its gate (and no wider than 200 m),
and a knife-edge gate is a tall narrow slot. Nothing runs once a frame: the rings are stood up again as each gate
is flown and when the world wraps round the jet.

**On screen.** The mission list ends with a "Proving flights" row (the aircraft's time and medal on the course it
flies). It opens the card, `#mission-prove`: what the course asks, the medal times with the ones this aircraft
holds, its best, whose course it is, and the four courses to pick from (one not built cannot be picked); "Fly"
flies it. In the air the course's name, its gates and the gold time stand a little below the middle of the screen
(`#mission-banner.intro`: lower and smaller than the words at the end, so the first ring shows above them) until
the first gate or five seconds (the run-in is free); the readout counts gates and the next gate goes out as the `at` of
`'mission:objective'` so the display points at it. After the last gate the banner gives the time, and then the
same sheet comes back as the end card: the time as the big figure, the medal, "A new best for the ..." or the
aircraft's best, gates flown flat, and what the next medal takes; "Fly again" or back to the card. Leaving by the
pause menu's Main menu shows no card; its Restart flies the course again from the start. A flight (or its card)
asked for while the hangar was open leads back there: the card's second button reads "Hangar" and opens the
hangar on its aircraft; "Fly again" keeps that.

**For other parts.** `game.missions.prove(kind)` flies at once (the hangar's button on an aircraft calls it with
no argument: that aircraft's course; the hangar is closed if it is open); false while flying.
`game.missions.openProving(kind)` shows the card instead. `game.missions.proving` is `{ courses, mine, flies, best
}`; `.course` the flight in progress; `.proved` how the last one came out. The quickest time is kept for each
aircraft under `game.store` key `proving` (`{ [aircraftId]: { [course]: seconds } }`). News `'proving:end' {
course, won, time, medal, gates, faults, jet }`; no `'mission:end'` is sent, so nothing is paid and no medal of
the hangar's is earned. `game.begin({ mode: 'proving', course })` is the mode.

**The gun run: gun and rockets only, flown in Node, still switched off.** Its data is in `COURSES.strike` (`sites`
stood on the island named by `at` through `io.sites`, the clock running from the start, `hurt` seconds added for
each point of damage taken) and `missions.js` flies it: targets counted on the readout through `'kill'`, the
island marked for the display, the same cards. `arms: 'guns'` (round 6) makes it a course for the gun and rockets
only: `gunsOnly()` in `missions.js` empties the missile rails, lends the Cinder rockets and brings them up as the
weapon the trigger fires, every frame of the flight, and the jet has its own weapons back after. It is off because
it has no medal times (`isBuilt` asks for them), so the card says "Not built yet" and nothing the player can press
reaches it. `tools/missionflytest.node.mjs` strafes it (in low, rockets and the gun from close in, off at 400 m,
round again from 2,200 m) with the real fight over the real Kiln Head and each aircraft's armour, rockets and gun
fitted as the arsenal fits them. Measured over three flights each with that pilot (mean seconds, damage included):
Ashwing 105, Switchback 112, Quickthorn 113, Wishbone 114, Pennant 123, Ironbark 131, Longreach 136, Bulwark 148,
Broadleaf 159, with some flights of the last two out of time. So it is still the wrong way round, and the pilot is
touchy (other break-off distances fail to finish in every aircraft). With the targets scattered over the island,
how soon an aircraft is round for the next pass decides it, and this pilot kills one target a pass whatever the
gun. Also tried, in a scratch run only: the same six in one line 250 to 300 m apart, as they are and with 2.5 and
4 times the armour. Worse: most flights ran out of time in every aircraft. The pilot is the weak link, so it comes
first: one that holds the nose down the line, fires rockets from 1,200 m and the gun from 1,000 m, and does not
break off while the next target is ahead. Then the layout and the targets' armour can be set so a big gun takes
the line in one run where a small one comes round again, with gold where the Ironbark makes it and the Ashwing
cannot. Then give `medals` their times: that is the switch. The gun run's cards and readout have still never been
in a browser.

**`game.missions.listFor(id)` (round 7)**: the mission list as any one aircraft has flown it, for the hangar's
page for each aircraft. An array of the list's rows (`id, name, place, blurb, number, unlocked, cleared, rank,
score, time`), each with `mine`: `{ rank, time, score }` for that aircraft (its own best rank and quickest win),
or null when it has not cleared the mission. On the array itself: `aircraft` (the id), `own` (the id of the
course that is the aircraft's own) and `proving`: one entry for each built course, `{ id, name, own, time, medal,
gold, silver, bronze }` (`time` and `medal` null when not flown; `medal` is 'Gold', 'Silver', 'Bronze' or null).
It takes an id or an aircraft; nobody needs the store keys `missions` and `proving` for this any more.

## The aircraft on the briefing

The briefing reads `game.progress?.airframe` (`name`, `short`, `kind`, `armour`, `missiles`, `fly`) and says what is
being flown ("Aircraft: SF-26 Ashwing · All-rounder."); the debrief's top line names it too. Each mission has `suits: { by, text }`: one plain line of
advice, and what the mission leans on (`armour`, `turn`, `speed` or `missiles`). `fit(mission, airframe)` compares
that number with the first jet's (1, or 60 missiles): 7% or more above adds "Your Ashwing fits.", 7% or more below
"...is not built for it: fly with care.". It never keys on an id or a kind, and nothing is ever locked.
"Change aircraft" (`#br-change`, shown when there is a hangar) calls `game.hangar.open({ tab: 'jets' })` and
remembers the briefing; when the hangar closes (seen at once through a MutationObserver on `#hangar`, or on the
next `'frame'`) the same briefing is put back with the aircraft now chosen. Opening a briefing also calls
`game.scenery?.prepareSky?.(sky)`.

## Adding a mission

Add an object to `MISSIONS` in `mission-data.js`. It is locked until the one before it has been cleared. (One for the second act goes into `ACT_TWO` in
`mission-act2.js`, with the class that runs it in `JOBS`, its `medal` and its `plan` on the mission itself (`src/mission-north-plans.js`),
and line keys with a number of their own: a letter for who speaks, the number, a word: `a21Go`. The number is the pack its recordings are fetched in.) Say its
`kind` (`'dogfight'`, `'defence'`, `'strike'`, `'hold-out'`, `'escort'`, `'low run'` or `'hunt'`: `KINDS`), and add its medal (`clear-<id>`) in
`src/medals.js`: the briefing shows it beside the place, and
the hangar's medals (`missionKind` in `src/medals.js`, the "All trades" medal) read it rather than guess from the
first objective, which named the strike on ground targets a dogfight. A phase's
objective is `{ type: 'destroyAll' }` (everything this phase sends in), `{ type: 'destroy', count }`,
`{ type: 'survive', seconds }`, `{ type: 'protect' }` (every bomber this phase sends is dealt with: shot down, or
through), `{ type: 'sink' }` (every cargo ship this phase sends is dealt with: sunk, or through) or
`{ type: 'targets' }` (every ground target the mission has put down so far is destroyed; with `kind: 'radar'`,
every one of that kind), or the escort's, the low run's and the hunt's (above). Enemies come
from `groups` (sent on their times, or early once the sky is empty; a `survive` phase keeps to its times) and from
`reinforce` (top-ups while fewer than `keep` are left; only the last phase of a count stops at exactly the number
needed). A group of ships is `{ ships: ['escort', 'cargo', 'cargo'], run, side, speed }`; the fight holds six
ships, sinking ones included (16 s each), so keep a mission to six in all. A group of ground targets is
`{ sites: [{ kind, x, z, calm, beside }] }` (`gun`, `missile`, `radar`, `fuel`; `x` and `z` in metres from the goal,
along the world's own x and z; twelve at most, wrecks included). A group of jets may carry `tough` (armour multiplied: a leader).
Then run `node tools/missiontest.node.mjs` (words, radio keys, rank scores, the rules) and
`node tools/missionflytest.node.mjs` (flies it with the real fight; see Testing).

## Radio lines

**How people talk (Spencer's rule, Dec 29).** Nobody is proper or formal. "It's coming right for you!", never "It is coming right for you." So: contractions
always (it's, don't, you're, they've, that's, there's, nobody's), short everyday words, half sentences where a person would leave the rest out, "guys", "yeah",
"kids", "hang on". American spelling and words (truck, harbor, color, meters, dock). A character keeps his own manner (Evensong is still tired and kind, the
Quartermaster still counts money), but says it the way he would across a table. The same for every word on the screen: goals, hints, notices, cards. Say a line
aloud before it is recorded; if you would not say it to a friend, write it again. The direction in front of a line is "relaxed", never "calm" or "exact".

A line is said by its key: `start: { say: 'm2Start' }` on a phase, a tip or a group, or `calls: { leak, lastLeak,
ward, fire, hit, seen, beam, high, missed, ghost, win }` on the mission (the comment in `mission-data.js` says when each is said). Keys in `mission-lines.js` carry their speaker and words, so a line with no recording yet is
shown as words on screen; write the words exactly as they should be spoken. Older recorded lines (`mWin`, `mLeak`,
`mHalf`, `eAce` ...) are used by key alone. `node tools/missiontest.node.mjs lines` prints the lines still waiting
for a recording. The briefing's paragraphs are lines too (`brief: [keys]`): they are read out once recorded.
Said without being asked for in the data: `mMinute` (a minute left), `mLastLife`, `mLeak`, `eAce` (an ace arrives),
`eAceDown`, and at the end `mWin` (or the mission's own `calls.win`), `mFlawless` (no damage at all) or `mLose`.

## The goal: bombers, convoys and marks

A mission with `goal: { island, reach }` is about a place: `game.scenery.base` when the island named is the one the
base is on, or else the middle of the island. A group with `run` and `side` is placed by the goal (`placeBy` in
`mission-logic.js`): `run` metres from it, `side` degrees round it from the line that runs from the goal out through
the player; so `side: 0` is the player's own line. A `reinforce` can have `run` and `sides` too.

- **Bombers** (a mission with `leaks`): a heavy is sent in with the fight's own `goal` (`combat.spawn(n, { kind:
  'heavy', goal })`). The fight flies it there and takes it out; `missions.js` hears `'through'` and calls
  `run.leak()`, and hears `'kill'` (whose third detail is the enemy) for the ones shot down. Nothing is steered
  from here. One thing is left over: `faceGoal` turns a bomber toward its goal once, as it is sent in, because
  `spawn` points every arrival at the player (asked of the arsenal: then it can go).
- **Convoys**: `io.ships` puts a group's ships in line through `combat.spawnShips`, heading for the goal. Each
  frame `convoy()` looks at the cargo ships still under way (six at most): one inside `reach` is taken out with
  `combat.remove(e)` and counted with `run.leak()`. Sinking is heard through `'kill'` (how `'ship'`). The words for
  "through" come from the mission's `through: { one, many, row, why }` (bombers when left out).
- **Ground targets**: `io.sites` stands each on the nearest level ground to its place (`levelSpot` in
  `mission-logic.js`, a fixed search out to 420 m with the scenery's `heightAt`; with no scenery they go where
  asked) through `combat.spawnSites`. One marked `beside: true` keeps its place next to the one before it, which
  is how fuel tanks are put within a blast (130 m) of what they should take with them. `missions.js` keeps those
  still standing in `game.missions.targets`, counts them by kind each frame for the rules (`facts.targets`,
  `facts.kinds`) and hears `'kill'` with how `'site'` (a site the mission did not build is not counted). Scores
  are `TARGETS` in `mission-logic.js`: gun site 600, missile site 700, radar 500, fuel tanks 400, on their own
  debrief row "Targets destroyed". The island is marked for the display (`at`) while any stand. `tools/
  missiontest.node.mjs` builds the real Stonewake and checks every target finds dry, level ground.
- **A fight that honours goals** (`combat.honoursGoal === true`, from round 4; the arsenal's ship then slows and
  stops where it arrives and stays a target): `faceGoal` is not called, the ships of a convoy are each given a
  berth, `goal: { x, z, reach: 220 }`, on their own line (the first cargo ship's `reach` short of the place, the
  others' ahead of and astern of it by their places in the line, so they stop in line and not on top of each other),
  the news `'arrive'` (the ship, in either of its first two details, bare or as `{ ship }`) counts a cargo ship
  through and leaves the ship to the fight. Two backstops, so a ship the fight never reports still counts: the
  ring in `convoy()` shrinks to three quarters of `reach` (such a ship is taken out with `combat.remove`), and a
  cargo ship that has stopped within `reach` + 600 m has tied up (counted, left afloat). With `honoursGoal`
  unset everything works as in round 3. `tools/missionflytest.node.mjs` checks all of this with the switch
  forced on and off, whichever kind of fight it is run against. Read against the arsenal's code as merged in
  round 5 (`_ship` in `src/combat.js`): `'arrive'` goes out once with the ship itself as its first detail, a
  berth's `reach` is honoured (400 m when none is given), the ship then stops and stays a target, and a ship
  with a goal of its own steers for it whether or not it follows another. Nothing here had to change.
- **Marks**: `'mission:objective'` carries `at: [{ x, y, z, name }]`, the places worth pointing at: the cargo
  ships under way, and the goal when it is not the scenery's base (while ships, bombers or ground targets remain) (the display marks the base and every enemy jet
  by itself). The entries are kept up to date every frame (the same objects, world metres as `flight.pos`) and the
  news is sent again every two seconds while there are any, and whenever their number changes.
  `game.missions.marks` is the same list; `.goal` (`{ x, z, reach, name, base }` or null), `.bombers` and `.cargo`
  say the rest.

## Difficulty

`LEVELS` in `mission-logic.js`, read from `game.arsenal.level` at launch: Easy gives one more life, lets one more
bomber through and scores x0.8; Hard lets one fewer through and scores x1.25. The clock is the same at every level
because Sundial says the minutes out loud. Turning the level down in the pause menu scores as the easier level.

## What the rest of the game can use

- `game.missions.list`: every mission as `{ id, name, place, blurb, number, unlocked, cleared, rank, score, time }`
  (`time`: the quickest win in seconds, shown under the rank in the mission list).
- `game.missions.current`: the mission being flown (its data), or null. `game.missions.run` is the flight itself
  (`time`, `kills`, `sunk`, `wrecked`, `sites`, `points`, `phase`, `leaks`, `lim`, `over`).
- `game.missions.targets`: the mission's ground targets still standing. `game.missions.campaign`: see above.
  `game.missions.friends`: the friendly aircraft this mission has sent in (the fight's own objects).
- `game.missions.start(id)`: fly a mission (false if locked, unknown, or already flying). `game.missions.open()`
  shows the mission list.
- News: `campaign:done { missions, score, time, rank }` (once, when the last mission is first cleared),
  `mission:start { id, name }`, `mission:objective { text, done, total, at }`, and
  `mission:end { id, won, score, rank, kills, friendKills, sunk, wrecked, time, damage, losses, leaks, level, quit, jet, tries, resumed, across,
  wards, seen, daily }` (`kills`:
  the player's own; `friendKills`: jets friends shot down, worth nothing; `wrecked`: ground
  targets destroyed; `jet`: the id of the aircraft it was flown in, or null). `quit` is true when the
  player left by the pause menu (Main menu or Restart); such a mission is never `won`.
- Saved under `game.store` key `missions`: `{ [id]: { cleared, rank, score, time, fast } }`: the best rank, the best
  score with its time, and `fast`, the quickest win.
- From other parts, all optional: `game.arsenal.level`, `game.scenery.base`, `.islands`, `.setSky(name)` (called with
  the mission's `sky` just before the flight starts), `game.progress.lastPay.n` and the `'medal'` news (the debrief),
  `game.progress.owns('weapon', 'cinder')` (the briefing of a mission with ships), `game.hangar.open()` (the Hangar
  button on the debrief, shown when credits were earned), `game.progress.airframe`, `game.hangar.open({ tab:
  'jets' })` and `.isOpen` (the briefing's aircraft line and "Change aircraft"), `game.scenery.prepareSky(name)`,
  `game.scenery.heightAt` (ground targets), `combat.spawnSites`, `combat.honoursGoal` and the news `'arrive'`.

## Score

500 for a fighter, 300 a drone, 900 a heavy, 1,500 an ace; 700 for a cargo ship and 1,500 for a warship (their own
row, "Ships sunk"; the arsenal's 300 and 600 are on its own scale, where a fighter is 100); 600 for a gun site, 700
a missile site, 500 a radar and 400 for fuel tanks (their own row, "Targets destroyed"); 250 more for a gun kill; 2,000 for finishing; 10 a second
under the mission's par time; minus 4 for each point of damage taken, 1,000 for each time shot down and 750 for each
bomber or cargo ship through; then times the difficulty. A jet a friend shoots down scores nothing (its own row,
"Shot down by friends", when there are any). Each mission sets the totals needed for S, A and B, on each level
(`ranksAt(mission, level)`; one with no numbers for a level uses Normal's by that level's share of the score). 200 to 300 for each part of the flying fortress and
1,500 for its core ("Parts shot away").

### What the stand-ins make (round 12)

A mission that was won is worth `SCORE.least` (1,000) whatever it cost (round 22: a row of its own on the debrief, "Won all the same"): a slow pilot won White Water and Low Tide for nothing.

`node tools/missionranks.node.mjs all 4`: for each level, the middle score, the mean time and the five ranks (`-`: lost) of the sharp / fair / slow stand-in
(also `needles-eye`, `rivals`, `daily:14`; `JSON=file` keeps every score). S is about the middle of what the sharp one makes, A what the fair one makes most days, B the
slow one's. The fight moves under it: run it again when missiles, flak or armour change. This table was flown on Dec 25
on round 11's merged fight with FOES' and REPLAY's first work of round 12 over it, four flights each; the letters are by the ranks as they stand now, lowest score first (three of four for Long Arms and
Heavy Weather). In Needle's Eye the sharp stand-in flies into the wall once a flight at the bend below the yard: a pilot who does not makes 1,300 more, so its ranks were left alone.

| Mission | Easy | Normal | Hard |
| --- | --- | --- | --- |
| Last Light | 7,392 1:30 AAAS / 7,392 1:26 AAAS / 7,336 1:50 BBAA | 9,210 1:37 AASS / 9,120 2:01 AASS / 8,174 2:56 CBBB | 11,338 1:49 AAAS / 10,920 2:07 BAAA / 8,393 3:22 CCCB |
| Harrow Watch (round 23, three) | 9,965 1:44 / 10,917 2:00 / 9,851 2:23 | 12,578 2:03 / 11,146 2:20 / 9,068 2:49 | 13,583 2:09 / 11,558 2:36 / 9,858 2:55 (two of three) |
| Wasp Season (round 23, three) | 9,624 2:37 / 9,346 2:45 / 9,171 3:15 | 12,010 2:30 / 11,610 2:57 / 9,378 4:13 | 14,638 2:51 / 14,295 3:00 / 10,143 4:31 (all won) |
| Salt Road (round 22, three) | 7,826 1:18 / 7,691 1:38 / 6,798 3:08 | 10,312 1:32 / 8,358 2:46 / 4,786 4:50 | 10,403 2:04 / 8,218 3:22 / 3,318 5:00 (all won) |
| Midnight Hold (round 21, five) | 9,920 3:02 / 9,000 3:02 / 8,000 3:02 | 11,250 3:02 / 9,014 3:04 / 7,578 3:03 | 13,750 3:02 / 8,250 3:08 / 7,308 3:09 (four of five) |
| Cold Morning (round 22, three) | 9,419 2:12 / 9,186 2:28 / 8,618 3:37 | 11,266 2:50 / 10,832 3:16 / 9,398 3:55 | 11,875 3:31 / 9,775 3:58 / 7,210 5:34 (two of three) |
| Long Shadows (round 22, three) | 10,680 1:50 / 10,256 1:57 / 9,384 2:19 | 12,650 2:11 / 13,230 2:17 / 12,084 3:36 | 15,875 2:14 / 15,883 2:44 / 14,620 3:43 (all won) |
| Slow Freight (round 22, three) | 14,240 3:24 / 13,221 3:24 / 12,646 3:24 | 18,300 3:24 / 15,122 3:24 / 12,100 3:24 (two of three) | 19,828 3:24 / 16,830 3:24 / 13,788 3:24 (two of three) |
| Low Tide | 4,712 2:02 AAAA / 4,867 1:40 SSSS / 1,056 1:40 CCCC | 5,890 2:02 SSSS / 5,590 2:03 AAAA / 0 2:08 CCCC | 7,288 2:08 SSSS / 6,928 2:10 AAA- / 0 2:21 CC-- |
| Nightwharf (round 23, three; struck once a flight) | 9,526 3:43 / 9,957 4:45 / 9,163 6:36 | 12,320 4:16 / 12,496 7:11 / 10,404 10:07 | 16,893 4:59 / 11,725 7:57 / 10,225 11:30 (two of three) |
| Long Swell (round 21, four) | 11,307 2:09 / 9,373 2:51 / 9,970 5:34 | 12,732 2:45 / 13,132 5:04 / 7,228 8:07 | 17,125 3:22 / 13,445 5:50 / 9,725 10:49 (all won) |
| Small Light (seven) | 9,813 4:43 SSSSSSS / 9,750 4:32 SASSSSS / 9,245 4:30 SSSABSS | 12,073 4:42 SSSSSSS / 11,692 4:32 SASSSSS / 8,777 4:30 B--BABC | 14,664 4:42 SSASSSS / 14,133 4:32 SASAS-A / 8,286 4:30 B--B--- |
| Following Sea (round 21, five) | 8,379 6:03 / 8,379 6:12 / 7,264 6:55 | 10,680 6:34 / 10,466 6:55 / 7,950 8:32 | 10,573 6:28 / 10,315 6:59 / 9,938 7:40 (four of five) |
| Lights Out (five) | 10,952 5:44 SSSSS / 10,920 6:27 SSSSS / 10,392 7:42 SASAS | 12,337 5:40 / 13,155 6:55 / 10,764 9:56 (all won) | 16,738 6:09 / 13,871 7:16 / 12,353 11:10 (all won) |
| White Water (round 21, five) | 8,109 2:35 / 8,175 3:20 / 2,491 4:51 | 10,089 2:36 / 9,647 3:00 / 0 5:04 | 12,641 2:30 / 12,599 2:52 / 698 4:47 (all won) |
| Evensong (round 21, five) | 12,760 3:39 / 10,477 3:59 / 11,470 4:24 | 14,496 4:23 / 13,720 4:48 / 13,962 5:21 | 21,463 4:40 / 18,788 5:28 / 15,020 5:55 (all won) |
| Needle's Eye | 4,930 1:09 SSSS / 3,011 1:30 CBBB / 3,709 1:48 AAAA | 3,686 1:32 BBBB / 3,578 1:37 BBBB / 1,834 2:51 CCCB | 4,543 1:34 BBBB / 1,838 2:17 CCCC / 0 3:10 C--- |
| Long Arms | 7,950 4:28 ASS / 7,339 5:04 BAA / 7,206 5:55 BBA | 10,620 4:48 ASS / 10,016 5:50 BAA / 9,734 7:20 CAA | 14,230 6:21 ASS / 13,428 6:31 BAA / 10,210 8:31 CBA |
| Heavy Weather | 6,648 7:23 BAA / 6,952 5:06 AAA / 7,570 8:54 BSS | 8,060 6:43 ASS / 6,966 6:12 BAS / 5,622 10:15 CBB | 5,920 7:00 BAS / 7,115 6:15 BSS / 0/4 won |

The duels (five each, all won; seconds on Normal, sharp / fair / slow): Magpie 65 / 66 / 84 (round 22), Tollgate 53 / 81 / 133 (round 22), Wren 42 / 50 / 78, Lamplighter 41 / 51 / 74, Daybreak 53 / 63 / 104,
Old Seven 86 / 92 / 163 (round 24, in the real storm's clouds: 93 / 107 / 159; before that five to nine minutes, because hunted he went down under the storm's lid, where nothing locks: `style: 'over'` now takes him up). `best` in `RIVALS` is the sharp one's score and so the S; an A may take 40 s longer, a B 90.

## Testing

- `node tools/missiontest.node.mjs`: the rules and the data, in plain Node (also the campaign summary, the aircraft
  fit, and the strike's targets on the real Stonewake).
- `node tools/missionleave.node.mjs [mission,mission or all] [again,left,hit,down,won]` (12 s of the processor): every mission and two rivals broken off in the middle of its own
  moment, five ways, and then a free flight: whatever is left standing is named. A new moment gets a line in its table `MOMENTS`.
- `node tools/missionflytest.node.mjs [easy|normal|hard] [flights]`: flies every mission from start to finish in
  plain Node (a few seconds) with the real fight, the real jet and the real `missions.js` behind a stand-in page,
  flown by the arsenal test's stand-in pilot. It prints time, kills, targets, bombers through, damage and score for
  each flight: use it to tune. The stand-in wins the first seven on Easy, Normal and Hard. Against ground targets it
  takes the radar first and flies out to 3.5 km between runs (a jet that steers straight at a point on the ground
  circles it for ever). Its sea is flat: the targets stand at sea level there, so it says nothing about the hill.
  It also leaves the bombers, the convoy and the strike alone to see what happens, and reads the marks.
- `node tools/missionninetest.node.mjs [easy|normal|hard] [flights] [show]`: missions 8 and 9 with a pilot each, over the real
  islands, and the checkpoints of 4 to 9 (`show` prints a line every five seconds).
- Chrome, eight short files, each one page load and well under two minutes; run any of them as
  `flock -w 300 /tmp/chrome.lock node tools/<file>` (screenshots in `shots/`). All use `?mspeed=6`, which makes
  mission time (not the fight) run six times as fast.
  - `missiontest.chrome.mjs`: title, list, briefing, Mission 1 by touch at 844x390, Restart and Main menu from the
    pause menu, Mission 1 lost at 390x844 (`shots/m-*.jpg`). A second argument `fight` adds a real fight (slow).
  - `mission23test.chrome.mjs`: Mission 2 at 667x375 with a bomber put through by hand; Mission 3 by keyboard alone.
  - `mission45test.chrome.mjs`: the convoy with one ship put through by hand, the debrief's Hangar button, the
    night hold with its clock run fast (`shots/n-*.jpg`).
  - `mission67test.chrome.mjs`: the list of nine, the strike's briefing with the aircraft line and the way to the
    hangar and back, the strike on the real island (radar first, a fuel tank taking its neighbours), the last
    mission, the closing screen at three sizes, the finished list (`shots/r-*.jpg`).
  - `missionninetest.chrome.mjs` (round 9, 83 to 124 s): the list and the report with nine missions on two sizes of phone, the escort,
    the low run (a beam, being seen, the cove, upright), the checkpoint on the debrief (`shots/k-*.jpg`).
  - `missionprovetest.chrome.mjs` (44 to 60 s): the list's top line and "Best" lines, the report's aircraft line, the
    row for the proving flights, the card, a speed run from the first ring to the end card, the knife edge at dusk
    and at night, the slalom's rings and opening words at dawn, the card on a phone held upright (`shots/p-*.jpg`).
  - `missionfriendtest.chrome.mjs` (round 6): the relief flight flying in at the end of Midnight Hold, the two
    wingmen joining in Long Shadows, two kills handed to a wingman (off the count, wingmen home, the debrief's
    row), and a proving flight asked for from the hangar leading back to it (`shots/f-*.jpg`).
- `node tools/missionranks.node.mjs [levels] [flights] [ids | daily:14]` (round 10): every mission flown by three stand-ins (sharp, fair, slow); `PARTS=1` prints how
  long each part of a mission took and what the damage came from. Not a check: it prints the table the ranks are set from.
- `node tools/missionextratest.node.mjs [level] [flights] [show]` (round 12) flies Long Arms and Heavy Weather with the pilots of `tools/missionpilots.mjs` (the ranks tool uses them too), a checkpoint of the second, and the
  landing's offer; `ONLY=ironwake:7` flies one. In a browser: `missionextratest.chrome.mjs` (`shots/x-*.jpg`).
- `node tools/missiontentest.node.mjs [level] [flights]` flies Mission 10; `node tools/missiondailytest.node.mjs` checks the daily sortie and its record.
  In a browser, both: `missiontentest.chrome.mjs` (`shots/n-*.jpg`).
- `node tools/missionrangetest.node.mjs` (round 7): the range in plain Node over the real Kiln Head, each aircraft with
  its own missiles and armour: three aircraft by default (the Ironbark makes gold, the first jet and the Pennant do
  not; left alone nothing ends); `all 6` flies all nine six times and prints the table above (gold for the three
  heavy aircraft in every flight and for no other in any).
- `node tools/missionprovetest.node.mjs`: the proving flights in plain Node: which course each aircraft gets, the
  rules (gates, the knife edge's bank and penalty), the rings, the saved times, the cards, and every built course
  flown with real aircraft to prove its medal times.
