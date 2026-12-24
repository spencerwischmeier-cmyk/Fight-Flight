# Missions: how the campaign is put together

Four files in `src/`, and the `zone: missions` part of `index.html`:

| File | What is in it |
| --- | --- |
| `mission-data.js` | The missions, as plain data. The comment at the top says what every field means. |
| `mission-lines.js` | Every radio line the missions speak that is theirs alone: key, speaker, exact words. |
| `mission-logic.js` | The rules: phases, objectives, fail rules, difficulty, score, rank, the saved record, and the sums for placing a group by a goal. No page, no 3D; runs in Node. |
| `missions.js` | The page's side: mission list, briefing, debrief, the objective readout, music, and the wiring into the fight (sending groups and convoys in, hearing what was shot down, sunk or got through, telling the display where to point). |

## The five missions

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
   fewer than four are left, an ace at 2:00. The three minutes do not run while the jet is down.

## Adding a mission

Add an object to `MISSIONS` in `mission-data.js`. It is locked until the one before it has been cleared. A phase's
objective is `{ type: 'destroyAll' }` (everything this phase sends in), `{ type: 'destroy', count }`,
`{ type: 'survive', seconds }`, `{ type: 'protect' }` (every bomber this phase sends is dealt with: shot down, or
through) or `{ type: 'sink' }` (every cargo ship this phase sends is dealt with: sunk, or through). Enemies come
from `groups` (sent on their times, or early once the sky is empty; a `survive` phase keeps to its times) and from
`reinforce` (top-ups while fewer than `keep` are left; only the last phase of a count stops at exactly the number
needed). A group of ships is `{ ships: ['escort', 'cargo', 'cargo'], run, side, speed }`; the fight holds six
ships, sinking ones included (16 s each), so keep a mission to six in all.
Then run `node tools/missiontest.node.mjs` (words, radio keys, rank scores, the rules) and
`node tools/missionflytest.node.mjs` (flies it with the real fight; see Testing).

## Radio lines

A line is said by its key: `start: { say: 'm2Start' }` on a phase, a tip or a group, or `calls: { leak, lastLeak,
win }` on the mission. Keys in `mission-lines.js` carry their speaker and words, so a line with no recording yet is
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
- **Marks**: `'mission:objective'` carries `at: [{ x, y, z, name }]`, the places worth pointing at: the cargo
  ships under way, and the goal when it is not the scenery's base (the display marks the base and every enemy jet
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
  (`time`, `kills`, `sunk`, `points`, `phase`, `leaks`, `lim`, `over`).
- `game.missions.start(id)`: fly a mission (false if locked, unknown, or already flying). `game.missions.open()`
  shows the mission list.
- News: `mission:start { id, name }`, `mission:objective { text, done, total, at }`, and
  `mission:end { id, won, score, rank, kills, sunk, time, damage, losses, leaks, level, quit }`. `quit` is true when the
  player left by the pause menu (Main menu or Restart); such a mission is never `won`.
- Saved under `game.store` key `missions`: `{ [id]: { cleared, rank, score, time, fast } }`: the best rank, the best
  score with its time, and `fast`, the quickest win.
- From other parts, all optional: `game.arsenal.level`, `game.scenery.base`, `.islands`, `.setSky(name)` (called with
  the mission's `sky` just before the flight starts), `game.progress.lastPay.n` and the `'medal'` news (the debrief),
  `game.progress.owns('weapon', 'cinder')` (the briefing of a mission with ships), `game.hangar.open()` (the Hangar
  button on the debrief, shown when credits were earned).

## Score

500 for a fighter, 300 a drone, 900 a heavy, 1,500 an ace; 700 for a cargo ship and 1,500 for a warship (their own
row, "Ships sunk"; the arsenal's 300 and 600 are on its own scale, where a fighter is 100); 250 more for a gun kill; 2,000 for finishing; 10 a second
under the mission's par time; minus 4 for each point of damage taken, 1,000 for each time shot down and 750 for each
bomber or cargo ship through; then times the difficulty. Each mission sets the totals needed for S, A and B.

## Testing

- `node tools/missiontest.node.mjs`: the rules and the data, in plain Node.
- `node tools/missionflytest.node.mjs [easy|normal|hard] [flights]`: flies every mission from start to finish in
  plain Node (about two seconds) with the real fight, the real jet and the real `missions.js` behind a stand-in page,
  flown by the arsenal test's stand-in pilot. It prints time, kills, bombers through, damage and score for each
  flight: use it to tune. The stand-in wins all five on Easy, Normal and Hard. It also leaves the bombers and the
  convoy alone to see them arrive, and reads the marks the display is sent.
- `flock -w 300 /tmp/chrome.lock node tools/mission45test.chrome.mjs`: missions 4 and 5 in the real page in about a
  minute (list of five, briefing, a convoy with one ship put through by hand, the debrief's Hangar button, the
  night hold with its clock run fast); screenshots in `shots/n-*.jpg`.
- `flock /tmp/chrome.lock node tools/missiontest.chrome.mjs`: plays the campaign by touch at 844x390, then portrait
  and 667x375 (Mission 2, with a bomber put through by hand; Mission 3 launched by keyboard alone), with screenshots
  in `shots/m-*.jpg`. It uses `?mspeed=6`, which makes mission time (not the fight) run six times as fast.
  It needs about three minutes of Chrome on the build machine: run it when the queue is short, or leave it to the
  full `tools/check.sh`.
