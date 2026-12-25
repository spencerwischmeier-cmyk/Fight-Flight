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
  it was worked out while the ship sank (`prepareSky`). `least: 22` keeps the part from being over before the light is seen.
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

## The three extras are one story (round 12)

`EXTRAS`: the yard that built the Nightwharf (Needle's Eye), the boat that got away from it (Long Arms), the cruiser that is left (Heavy Weather). All three open with the
campaign's last win; the blurb of each says why it comes now, the list numbers them +1 to +3, and the debrief of one leads on to the next. `game.missions.extras` is their list.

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
- *Radar or turrets first.* A group with `unless: 'radar'` never comes once that part is gone; what those jets would have been worth is paid at 60% (`SCORE.spared`, row "Jets never called in"), so the safer way is not the poorer one.
  Friends with `parts: { turret: 2 }` come in when so many parts are gone.
- Her two escorts are worth 1,500 each and need not be sunk; they hold their long missiles until one is hit or he is close, and stop for her crew when she goes down (`calm`).
- Stand-ins: 6 to 7 minutes for the sharp and the fair one, 10 to 12 for the slow, which never won on Hard.

## Coming home (round 12)

A won mission whose last part has `mood: 'home'` (Nightwharf, Long Arms, Heavy Weather) asks `game.landing.offer({ why: 'mission', onDone })` once the words "Mission accomplished" have stood their time. The sortie waits
(`homing`) until `onDone` is called; the debrief then says how the landing went and what it paid. No landing in the game, or none to be had just then: straight to the debrief, as before.

## The jammer and the gunship (round 11)

A jammer comes with the second flight of Cold Morning (it hides the two fighters, never the ground targets) and a gunship waits low on the transports' way in the second part of
Slow Freight. 800 and 1,200 points (`POINTS`). Both are also rules of the daily sortie, where the fight has the kind.

## The daily sortie (round 10)

The briefing shows the last seven days, a square a day with the rank it was won with (`weekOf`; the record's `log`, a week long), and the longest run.


`dailyFor(key)` makes a mission from the date (`dayKey()`, the player's own calendar): a job (sweep, bombers, convoy, strike, hold), a place, a sky, a name and one
rule (`TWISTS`): guns and rockets only, no flares, one load of missiles, low fuel (a clock), one life, aces, and a gunship, a jammer or helicopters over the base when `game.arsenal.kinds` has them.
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

Add an object to `MISSIONS` in `mission-data.js`. It is locked until the one before it has been cleared. Say its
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

`node tools/missionranks.node.mjs all 4`: for each level, the middle score, the mean time and the five ranks (`-`: lost) of the sharp / fair / slow stand-in
(also `needles-eye`, `rivals`, `daily:14`; `JSON=file` keeps every score). S is about the middle of what the sharp one makes, A what the fair one makes most days, B the
slow one's. The fight moves under it: run it again when missiles, flak or armour change. This table was flown on Dec 25
on round 11's merged fight with FOES' and REPLAY's first work of round 12 over it, four flights each; the letters are by the ranks as they stand now, lowest score first (three of four for Long Arms and
Heavy Weather). In Needle's Eye the sharp stand-in flies into the wall once a flight at the bend below the yard: a pilot who does not makes 1,300 more, so its ranks were left alone.

| Mission | Easy | Normal | Hard |
| --- | --- | --- | --- |
| Last Light | 7,392 1:30 AAAS / 7,392 1:26 AAAS / 7,336 1:50 BBAA | 9,210 1:37 AASS / 9,120 2:01 AASS / 8,174 2:56 CBBB | 11,338 1:49 AAAS / 10,920 2:07 BAAA / 8,393 3:22 CCCB |
| Harrow Watch | 9,878 1:55 ASSS / 10,309 2:18 ASSS / 9,477 2:47 CBAA | 12,792 2:21 ASSS / 10,628 2:48 BBAA / 9,182 3:09 BBBB | 13,080 2:36 BBSS / 12,038 2:55 BAAA / 9,510 3:25 CB-- |
| Wasp Season | 9,360 2:56 AASS / 9,416 2:49 AASS / 8,990 3:33 BBBA | 11,510 3:11 BASS / 11,172 3:00 BAAS / 10,662 4:03 BBAA | 14,588 3:01 ASSS / 12,775 3:13 AAAA / 7,863 4:18 CCCB |
| Salt Road | 7,422 2:28 BBAS / 7,461 2:12 BBSS / 5,317 3:37 CBBB | 9,870 2:25 ASSS / 6,610 3:08 BBAA / 3,620 4:18 B--- | 9,743 2:27 ASSS / 7,070 3:18 BA-- / 0/4 won |
| Midnight Hold | 8,840 3:02 AAAS / 9,050 3:02 BASS / 8,090 3:02 BBBB | 10,864 3:02 ASSS / 9,328 3:02 BBAA / 5,664 3:06 CCCB | 13,000 3:05 AASS / 10,120 3:07 CAAA / 3,563 3:10 CCCB |
| Cold Morning | 8,211 2:52 AASS / 7,963 3:11 BBAA / 7,906 3:19 BBAA | 10,254 2:41 BASS / 9,454 3:29 BBAA / 8,390 4:00 BBBA | 10,723 3:13 AASS / 8,188 4:15 BBBA / 4,455 6:05 CCC- |
| Long Shadows | 10,304 1:35 BASS / 10,440 1:43 AASS / 8,792 2:19 BBBA | 12,760 1:50 BSSS / 12,610 2:10 AASS / 11,804 2:46 BBAA | 15,713 2:02 AASS / 14,813 2:27 BAAA / 14,545 3:19 BBAS |
| Slow Freight | 13,635 3:24 AASS / 13,416 3:24 BAAA / 12,202 3:24 CCBB | 16,548 3:24 BASS / 12,600 3:24 BBBA / 11,440 3:24 CBBB | 20,450 3:24 AASS / 16,355 3:24 AAAA / 12,970 3:24 CB-- |
| Low Tide | 4,712 2:02 AAAA / 4,867 1:40 SSSS / 1,056 1:40 CCCC | 5,890 2:02 SSSS / 5,590 2:03 AAAA / 0 2:08 CCCC | 7,288 2:08 SSSS / 6,928 2:10 AAA- / 0 2:21 CC-- |
| Nightwharf | 9,646 4:22 BBAA / 10,118 5:54 AASS / 9,101 7:32 BBBB | 11,688 4:43 AAAS / 10,868 7:53 BAAA / 7,128 11:42 BBBB | 15,138 5:56 AASS / 8,530 9:55 CBBA / 7,870 13:19 CB-- |
| Needle's Eye | 4,930 1:09 SSSS / 3,011 1:30 CBBB / 3,709 1:48 AAAA | 3,686 1:32 BBBB / 3,578 1:37 BBBB / 1,834 2:51 CCCB | 4,543 1:34 BBBB / 1,838 2:17 CCCC / 0 3:10 C--- |
| Long Arms | 7,950 4:28 ASS / 7,339 5:04 BAA / 7,206 5:55 BBA | 10,620 4:48 ASS / 10,016 5:50 BAA / 9,734 7:20 CAA | 14,230 6:21 ASS / 13,428 6:31 BAA / 10,210 8:31 CBA |
| Heavy Weather | 6,648 7:23 BAA / 6,952 5:06 AAA / 7,570 8:54 BSS | 8,060 6:43 ASS / 6,966 6:12 BAS / 5,622 10:15 CBB | 5,920 7:00 BAS / 7,115 6:15 BSS / 0/4 won |

The duels (five each, all won; seconds on Normal, sharp / fair / slow): Magpie 38 / 47 / 82, Tollgate 38 / 50 / 77, Wren 42 / 50 / 78, Lamplighter 41 / 51 / 74, Daybreak 53 / 63 / 104,
Old Seven 86 / 92 / 163. `best` in `RIVALS` is the sharp one's score and so the S; an A may take 40 s longer, a B 90.

## Testing

- `node tools/missiontest.node.mjs`: the rules and the data, in plain Node (also the campaign summary, the aircraft
  fit, and the strike's targets on the real Stonewake).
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
  flown with real aircraft to prove its medal times.This table was flown on Dec 25
on round 11's merged fight with FOES' and REPLAY's first work of round 12 over it, four flights each; the letters are by the ranks as they stand now, lowest score first (three of four for Long Arms and
Heavy Weather). In Needle's Eye the sharp stand-in flies into the wall once a flight at the bend below the yard: a pilot who does not makes 1,300 more, so its ranks were left alone.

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
  it was worked out while the ship sank (`prepareSky`). `least: 22` keeps the part from being over before the light is seen.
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

## The three extras are one story (round 12)

`EXTRAS`: the yard that built the Nightwharf (Needle's Eye), the boat that got away from it (Long Arms), the cruiser that is left (Heavy Weather). All three open with the
campaign's last win; the blurb of each says why it comes now, the list numbers them +1 to +3, and the debrief of one leads on to the next. `game.missions.extras` is their list.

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
- *Radar or turrets first.* A group with `unless: 'radar'` never comes once that part is gone; what those jets would have been worth is paid at 60% (`SCORE.spared`, row "Jets never called in"), so the safer way is not the poorer one.
  Friends with `parts: { turret: 2 }` come in when so many parts are gone.
- Her two escorts are worth 1,500 each and need not be sunk; they hold their long missiles until one is hit or he is close, and stop for her crew when she goes down (`calm`).
- Stand-ins: 6 to 7 minutes for the sharp and the fair one, 10 to 12 for the slow, which never won on Hard.

## Coming home (round 12)

A won mission whose last part has `mood: 'home'` (Nightwharf, Long Arms, Heavy Weather) asks `game.landing.offer({ why: 'mission', onDone })` once the words "Mission accomplished" have stood their time. The sortie waits
(`homing`) until `onDone` is called; the debrief then says how the landing went and what it paid. No landing in the game, or none to be had just then: straight to the debrief, as before.

## The jammer and the gunship (round 11)

A jammer comes with the second flight of Cold Morning (it hides the two fighters, never the ground targets) and a gunship waits low on the transports' way in the second part of
Slow Freight. 800 and 1,200 points (`POINTS`). Both are also rules of the daily sortie, where the fight has the kind.

## The daily sortie (round 10)

The briefing shows the last seven days, a square a day with the rank it was won with (`weekOf`; the record's `log`, a week long), and the longest run.


`dailyFor(key)` makes a mission from the date (`dayKey()`, the player's own calendar): a job (sweep, bombers, convoy, strike, hold), a place, a sky, a name and one
rule (`TWISTS`): guns and rockets only, no flares, one load of missiles, low fuel (a clock), one life, aces, and a gunship, a jammer or helicopters over the base when `game.arsenal.kinds` has them.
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

Add an object to `MISSIONS` in `mission-data.js`. It is locked until the one before it has been cleared. Say its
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

`node tools/missionranks.node.mjs all 4`: for each level, the middle score, the mean time and the five ranks (`-`: lost) of the sharp / fair / slow stand-in
(also `needles-eye`, `rivals`, `daily:14`; `JSON=file` keeps every score). S is about the middle of what the sharp one makes, A what the fair one makes most days, B the
slow one's. The fight moves under it: run it again when missiles, flak or armour change. This table was flown on Dec 25
on round 11's merged fight with FOES' and REPLAY's first work of round 12 over it, four flights each; the letters are by the ranks as they stand now, lowest score first (three of four for Long Arms and
Heavy Weather). In Needle's Eye the sharp stand-in flies into the wall once a flight at the bend below the yard: a pilot who does not makes 1,300 more, so its ranks were left alone.

| Mission | Easy | Normal | Hard |
| --- | --- | --- | --- |
| Last Light | 7,392 1:30 AAAS / 7,392 1:26 AAAS / 7,336 1:50 BBAA | 9,210 1:37 AASS / 9,120 2:01 AASS / 8,174 2:56 CBBB | 11,338 1:49 AAAS / 10,920 2:07 BAAA / 8,393 3:22 CCCB |
| Harrow Watch | 9,878 1:55 ASSS / 10,309 2:18 ASSS / 9,477 2:47 CBAA | 12,792 2:21 ASSS / 10,628 2:48 BBAA / 9,182 3:09 BBBB | 13,080 2:36 BBSS / 12,038 2:55 BAAA / 9,510 3:25 CB-- |
| Wasp Season | 9,360 2:56 AASS / 9,416 2:49 AASS / 8,990 3:33 BBBA | 11,510 3:11 BASS / 11,172 3:00 BAAS / 10,662 4:03 BBAA | 14,588 3:01 ASSS / 12,775 3:13 AAAA / 7,863 4:18 CCCB |
| Salt Road | 7,422 2:28 BBAS / 7,461 2:12 BBSS / 5,317 3:37 CBBB | 9,870 2:25 ASSS / 6,610 3:08 BBAA / 3,620 4:18 B--- | 9,743 2:27 ASSS / 7,070 3:18 BA-- / 0/4 won |
| Midnight Hold | 8,840 3:02 AAAS / 9,050 3:02 BASS / 8,090 3:02 BBBB | 10,864 3:02 ASSS / 9,328 3:02 BBAA / 5,664 3:06 CCCB | 13,000 3:05 AASS / 10,120 3:07 CAAA / 3,563 3:10 CCCB |
| Cold Morning | 8,211 2:52 AASS / 7,963 3:11 BBAA / 7,906 3:19 BBAA | 10,254 2:41 BASS / 9,454 3:29 BBAA / 8,390 4:00 BBBA | 10,723 3:13 AASS / 8,188 4:15 BBBA / 4,455 6:05 CCC- |
| Long Shadows | 10,304 1:35 BASS / 10,440 1:43 AASS / 8,792 2:19 BBBA | 12,760 1:50 BSSS / 12,610 2:10 AASS / 11,804 2:46 BBAA | 15,713 2:02 AASS / 14,813 2:27 BAAA / 14,545 3:19 BBAS |
| Slow Freight | 13,635 3:24 AASS / 13,416 3:24 BAAA / 12,202 3:24 CCBB | 16,548 3:24 BASS / 12,600 3:24 BBBA / 11,440 3:24 CBBB | 20,450 3:24 AASS / 16,355 3:24 AAAA / 12,970 3:24 CB-- |
| Low Tide | 4,712 2:02 AAAA / 4,867 1:40 SSSS / 1,056 1:40 CCCC | 5,890 2:02 SSSS / 5,590 2:03 AAAA / 0 2:08 CCCC | 7,288 2:08 SSSS / 6,928 2:10 AAA- / 0 2:21 CC-- |
| Nightwharf | 9,646 4:22 BBAA / 10,118 5:54 AASS / 9,101 7:32 BBBB | 11,688 4:43 AAAS / 10,868 7:53 BAAA / 7,128 11:42 BBBB | 15,138 5:56 AASS / 8,530 9:55 CBBA / 7,870 13:19 CB-- |
| Needle's Eye | 4,930 1:09 SSSS / 3,011 1:30 CBBB / 3,709 1:48 AAAA | 3,686 1:32 BBBB / 3,578 1:37 BBBB / 1,834 2:51 CCCB | 4,543 1:34 BBBB / 1,838 2:17 CCCC / 0 3:10 C--- |
| Long Arms | 7,950 4:28 ASS / 7,339 5:04 BAA / 7,206 5:55 BBA | 10,620 4:48 ASS / 10,016 5:50 BAA / 9,734 7:20 CAA | 14,230 6:21 ASS / 13,428 6:31 BAA / 10,210 8:31 CBA |
| Heavy Weather | 6,648 7:23 BAA / 6,952 5:06 AAA / 7,570 8:54 BSS | 8,060 6:43 ASS / 6,966 6:12 BAS / 5,622 10:15 CBB | 5,920 7:00 BAS / 7,115 6:15 BSS / 0/4 won |

The duels (five each, all won; seconds on Normal, sharp / fair / slow): Magpie 38 / 47 / 82, Tollgate 38 / 50 / 77, Wren 42 / 50 / 78, Lamplighter 41 / 51 / 74, Daybreak 53 / 63 / 104,
Old Seven 86 / 92 / 163. `best` in `RIVALS` is the sharp one's score and so the S; an A may take 40 s longer, a B 90.

## Testing

- `node tools/missiontest.node.mjs`: the rules and the data, in plain Node (also the campaign summary, the aircraft
  fit, and the strike's targets on the real Stonewake).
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
