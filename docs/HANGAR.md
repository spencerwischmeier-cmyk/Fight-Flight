# The hangar's corner of the game

Files: `src/hangar.js` (joins everything to the game and runs the `#hangar` screen), `src/progress.js` (the saved
pilot record, pure logic), `src/paint.js` (the paint schemes, pure data), `src/medals.js` (the medals, pure data),
and the painter in `src/jet.js`. Tests: `tools/progresstest.node.mjs` (plain Node) and
`tools/hangartest.chrome.mjs` (headless Chrome; `looks`, `flow` or both).

## `game.progress` (the saved pilot record)

Saved as JSON under `game.store` key `pilot`, with a version number `v`. A missing or damaged save gives a fresh
record; a half-good one keeps what can be kept.

- `credits`, `stats`, `medals`, `missions`, `owned`, `selected`, `kills`, `bestRank`: read only.
  - `stats`: `missileKills gunKills sorties time shotDown hits waves cleanWaves bestStreak missionsFlown
    missionsCleared bought earned` (`time` is seconds of flying; a sortie counts once it has lasted ten seconds).
  - `missions[id]`: `{ cleared, rank, score }`, the best rank and score so far for that mission.
  - `owned`: `{ jets: [...], paints: [...] }`; `selected`: `{ jet, paint }`.
- `earn(n, why)` adds credits; `spend(n)` takes them if they are there and says whether it did.
- `owns(kind, id)`, `buy('paint', id)` (gives `'ok' | 'owned' | 'short' | 'unknown'`), `select('paint', id)`.
- It sends `progress:change` (the record) after any change and `medal` (`{ id, name }`) when one is earned.

What pays (`PAY` in progress.js): missile kill 100, gun kill 150, every enemy down ("wave cleared") 150, a mission
cleared 400 plus 800 / 500 / 250 / 100 for rank S / A / B / C. A lost mission pays nothing.

It hears `begin`, `end`, `kill` (enemies left, `'missile'` or `'gun'`), `hit` (damage; 100 is shot down),
`respawn`, `wave`, `clear` and `mission:end` (`{ id, won, score, rank, ... }`).

## `game.hangar`

`open({ tab: 'paint' | 'record' })`, `close()`, `isOpen`. Opening hides `#start`; closing shows it again.
While it is open the camera is turned a little after the rig has placed it (hangar.js wraps `game.rig.update`), so
the jet shows beside the panel and not behind it. The turn eases away when it closes and stops when flying begins.

## Paint

`game.jet.setPaint(scheme)` puts a scheme from `PAINTS` (paint.js) on the player's jet. It repaints a 2048 x 2048
colour sheet of the player's own, so call it when the choice changes, never every frame. `jet.paint` (the plain grey
sheet the enemy jets borrow in combat.js) is never touched; `jet.paintId` is the scheme being worn.

A scheme is plain data: a base coat, optional `under` and `fin` coats, overlay tints for the lighter and darker
panels, marking colours, and a list of flat `shapes` in metres (see the top of paint.js). To add a scheme, add an
entry to `PAINTS`; to add a medal, add an entry to `MEDALS` with a `test(record)`.
