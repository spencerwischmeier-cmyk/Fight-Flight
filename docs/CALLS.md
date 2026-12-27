# Free flight between its waves (round 21)

`src/calls.js`; the check is `node tools/callstest.node.mjs` (`tune` lists every flight). The arsenal installs it; `?calls=0` leaves it out (so do `?fortress=1`, `?cruiser=1`, `?submarine=1`). Missions, the school and the bare
`Combat` of the checks never see it: `combat.calls` is null there.

A flight begins with a **call** in the first step (it used to begin with ten empty seconds), and there is another after every second wave (`EVERY`), then two at once to choose from.

| Call | What is sent | It is answered when | It is lost when |
| --- | --- | --- | --- |
| `pair` | two of ours crossing the nose 1.7 km ahead, one of them smoking, two fighters on their tails (three from wave 4, four from wave 9), who leave the player alone until he shoots or locks | the fighters are gone; half the pay for each friend alive. They fly with him through the next wave, then go home | both are shot down |
| `raider` | a bomber, 3.5 km ahead (two from wave 4), with a fighter or two from wave 2 on; to the airfield when that is 8 to 17 km off (its mark says AIRFIELD), else away. Just off the runway he meets it 8 km out, coming in | it is down, or both are | one gets there: about a minute |
| `courier` | one jet running home on the deck, 4.3 km ahead, 1.5 times as tough, with flares. So low it cannot be locked from further than 2.5 km (`k.close`; the display says GET CLOSER): it takes the burner | it is down | it is 9 km away |
| `duel` | an ace with a name circling 4 km ahead, who holds his fire until the player flies at him (2.4 km, nose on) or hits him | he is down | never: turn away for five seconds, or leave him for 45, and he goes. The next duel is his again, and he is better |
| `ships` | the small convoy, on open water; 95 s. Past a ship within 260 m, under 75 m up: 60 more, once | a cargo ship is sunk | the time is up |
| `lift` (round 22) | one of our transports (its shape is made behind the title), 44% whole, 1.5 km ahead, going to the airfield when that is 5 to 11 km off, else 8.6 km away; it goes round hills rather than over them (`_haul`). Two fighters behind it (three from wave 6), two more from ahead at 42% of the way, or three seconds after the first are down | it gets there; half the pay for getting there at all, the rest by how whole it still is | it is shot down (left alone: after about half a minute) |
| `swarm` (round 22) | eight to twelve drones, 3 km ahead, flying straight for a town 6.5 to 15 km off (`TOWNS`; its mark has the name). They shoot at nobody and turn for nobody, 42 s or so | half of them are stopped; paid by the share | more than half strike the town |
| `skim` (round 22) | a skimmer running over 11 km of open sea (`_lane` looks for it), 70% of its armour, its time by its box | it is stopped | it is there: about 70 s |
| `crossing` (round 22) | the Nightwharf, 6.6 km off, slantwise across his bows and away. Its guns sleep until it is hit or he is within 1.5 km (`GREAT.wakes`) | it has gone, and he shot something off it: 40 for each part | never: with nothing shot off, nobody's fault |

- **The crossing** comes by itself, once a flight, in the first lull after seven minutes (`GREAT.after`) if no great ship has come by then and the next wave has none. Its core cannot be opened on this visit. **What he shoots off it is missing at wave ten** (`met`, called by `_flow`).
- **Not everything is offered everywhere** (`_can`): no town near, no open sea, no transport's shape: another kind.

- **The first of a flight** is another one each time (`free-call` in the store). Somebody who has never cleared a wave gets the bomber, alone.
- **Choosing**: two marks 41 degrees either side of the nose. The nose within 17 degrees of one for 0.8 s takes it (the mark fills up); after 7.5 s the nearer one is taken. No button.
- **The bonus** (credits): each call pays its own, and it and every wave cleared add 15 for each one since he was last shot down, up to ten. Shot down: gone. The flight ends: paid. Landed by himself: half as much again.
  It is in the notices, and said in full on the first two flights that have one. `free-best` keeps the furthest wave: said once, when he passes it.
- **How hard**: by the wave, or half the furthest wave he has ever cleared (8 at most), whichever is more: who has been to wave twelve begins with two bombers and their escort.
- **The lull** between waves is 4.2 s (`LULL` in combat.js; 6 before round 22) and a wave begins at 6.6 km.
- **The words**: `node tools/callwords.node.mjs [minutes] [dice] [say]` flies it with the recordings' own lengths and lists every line late, cut or dropped, and who talks over the cockpit's warnings.
- `C.waveTimer` stands still while a call is on. A call has the wave number of the wave before it (0 for the first), so nothing that goes by the wave's number changes.
- News: `call` (kind, `on` `two` `met` `done` `lost` `gone`), `bonus` (what it is now, why). The words are `LINES`, shown until they are recorded.
